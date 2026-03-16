# quantum_model.py
import os
import numpy as np
import pandas as pd
import yfinance as yf
from sklearn.decomposition import PCA
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pennylane as qml

# Config
MODEL_DIR = "qmodels"
if not os.path.exists(MODEL_DIR):
    os.makedirs(MODEL_DIR)

# Hyperparams
N_PAST = 10            # how many past days used as features
N_QUBITS = 4           # number of qubits (PCA reduced dims)
LAYER_REPS = 3         # number of variational layers
EPOCHS = 80
BATCH_SIZE = 16
LEARNING_RATE = 0.03

device = qml.device("default.qubit", wires=N_QUBITS)


def fetch_data(symbol, period="240d"):
    stock = yf.Ticker(symbol)
    df = stock.history(period=period)
    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()
    if df.empty:
        raise ValueError("No data")
    return df


def construct_features(df, n_past=N_PAST):
    # Use percent returns of close price over past n_past days as features.
    closes = df["Close"].values
    X = []
    y = []
    for i in range(n_past, len(closes) - 1):
        window = closes[i - n_past:i]
        # features: normalized returns within window
        ret = (window[1:] - window[:-1]) / window[:-1]
        # include last day return as well
        last_ret = (closes[i] - closes[i - 1]) / closes[i - 1]
        feat = np.concatenate([ret, [last_ret]])
        X.append(feat)
        # label: 1 if next day close is higher than today's close, else 0
        label = 1 if closes[i + 1] > closes[i] else 0
        y.append(label)
    X = np.array(X)
    y = np.array(y)
    return X, y


def prepare_pipeline(X_train, X_predict, n_components=N_QUBITS):
    scaler = StandardScaler()
    Xs = scaler.fit_transform(X_train)
    pca = PCA(n_components=n_components)
    Xpca = pca.fit_transform(Xs)

    # transform the predict vector too (assume X_predict shaped (1, features))
    Xpred_scaled = scaler.transform(X_predict)
    Xpred_pca = pca.transform(Xpred_scaled)
    return scaler, pca, Xpca, Xpred_pca


def angle_embedding(features, wires):
    # angle embedding - each feature mapped to RX on a wire
    for i, v in enumerate(features):
        qml.RX(v, wires=i)


def variational_circuit(params, features):
    # angle embedding of features into first N_qubits wires
    angle_embedding(features, wires=range(N_QUBITS))
    # then layers of strongly entangling layers
    qml.templates.StronglyEntanglingLayers(params, wires=range(N_QUBITS))


@qml.qnode(device, interface="autograd")
def qnode(params, features):
    variational_circuit(params, features)
    return [qml.expval(qml.PauliZ(i)) for i in range(N_QUBITS)]


def circuit_output(params, features):
    # features expected small numbers; map qnode expectation to scalar probability
    exps = qnode(params, features)
    # combine expectations into a single score in [-1,1]
    score = np.tanh(np.sum(exps) / len(exps))
    # map to probability [0,1]
    prob = (score + 1.0) / 2.0
    return float(prob)


def train_params(X, y, epochs=EPOCHS, lr=LEARNING_RATE):
    # X: already PCA-reduced to N_QUBITS dims, shape (n_samples, N_QUBITS)
    # y: labels 0/1
    n_layers = LAYER_REPS
    # params shape for StronglyEntanglingLayers: (n_layers, n_wires, 3)
    params = np.random.normal(0, 0.1, size=(n_layers, N_QUBITS, 3), requires_grad=True)

    opt = qml.optimize.AdamOptimizer(stepsize=lr)

    def cost(p, X_batch, y_batch):
        loss = 0.0
        for xi, yi in zip(X_batch, y_batch):
            pred = circuit_output(p, xi)
            # binary cross-entropy
            pred = np.clip(pred, 1e-6, 1 - 1e-6)
            loss += - (yi * np.log(pred) + (1 - yi) * np.log(1 - pred))
        return loss / len(y_batch)

    n_samples = X.shape[0]
    for epoch in range(epochs):
        # simple minibatch loop
        idx = np.arange(n_samples)
        np.random.shuffle(idx)
        for start in range(0, n_samples, BATCH_SIZE):
            end = start + BATCH_SIZE
            batch_idx = idx[start:end]
            Xb = X[batch_idx]
            yb = y[batch_idx]
            params = opt.step(lambda p: cost(p, Xb, yb), params)
        # optional: print progress every 20 epochs
        if (epoch + 1) % 20 == 0 or epoch == 0:
            c = cost(params, X, y)
            print(f"[quantum training] epoch {epoch+1}/{epochs} cost={c:.4f}")
    return params


def model_file(symbol):
    return os.path.join(MODEL_DIR, f"{symbol.upper()}_params.npz")


def save_model(symbol, params, scaler, pca):
    path = model_file(symbol)
    # save params and scaler/pca params (only necessary components)
    np.savez(path, params=params, scaler_mean=scaler.mean_, scaler_scale=scaler.scale_,
             pca_components=pca.components_, pca_mean=pca.mean_, pca_explained=pca.explained_variance_)


def load_model(symbol):
    path = model_file(symbol)
    if not os.path.exists(path):
        return None
    npz = np.load(path)
    params = npz["params"]
    # rebuild scaler/pca objects from saved arrays
    scaler = StandardScaler()
    scaler.mean_ = npz["scaler_mean"]
    scaler.scale_ = npz["scaler_scale"]
    pca = PCA(n_components=N_QUBITS)
    pca.components_ = npz["pca_components"]
    pca.mean_ = npz["pca_mean"]
    pca.explained_variance_ = npz["pca_explained"]
    return {"params": params, "scaler": scaler, "pca": pca}


def train_and_save_model(symbol):
    # fetch data
    df = fetch_data(symbol, period="400d")
    X, y = construct_features(df)  # shapes (n_samples, feat_dim), (n_samples,)
    if len(X) < 50:
        raise ValueError("Not enough history to train (need ~50+ samples)")

    # we will use the last sample as the one we will predict later; use rest for train
    X_train_full, X_predict = X[:-1], X[-1].reshape(1, -1)

    scaler = StandardScaler()
    Xs = scaler.fit_transform(X_train_full)
    pca = PCA(n_components=N_QUBITS)
    Xpca = pca.fit_transform(Xs)

    # Train quantum params
    params = train_params(Xpca, y[:-1])  # y[:-1] aligns with X_train_full
    save_model(symbol, params, scaler, pca)
    return {"params": params, "scaler": scaler, "pca": pca, "X_predict": X_predict}


def predict_stock(symbol):
    """
    Returns dict:
    {
      "symbol": symbol,
      "decision": "BUY"/"SELL",
      "confidence": 0-100,
      "predicted_prob": 0-1,
      "mock": False
    }
    """
    symbol = symbol.upper()
    # try load model
    loaded = load_model(symbol)
    if loaded is None:
        # train new model and save
        trained = train_and_save_model(symbol)
        params = trained["params"]
        scaler = trained["scaler"]
        pca = trained["pca"]
        X_predict = trained["X_predict"]
    else:
        params = loaded["params"]
        scaler = loaded["scaler"]
        pca = loaded["pca"]
        # fetch latest window for prediction
        df = fetch_data(symbol, period="200d")
        X_all, _ = construct_features(df)
        if len(X_all) == 0:
            raise ValueError("Not enough data to form prediction features")
        X_predict = X_all[-1].reshape(1, -1)

    # transform X_predict
    Xpred_scaled = scaler.transform(X_predict)
    Xpred_pca = pca.transform(Xpred_scaled)
    features = Xpred_pca.flatten()

    prob = circuit_output(params, features)  # 0..1
    decision = "BUY" if prob >= 0.5 else "SELL"
    confidence = round(abs(prob - 0.5) * 200, 2)  # maps prob 0.5->0, 1->100
    return {
        "symbol": symbol,
        "decision": decision,
        "predicted_prob": round(prob, 4),
        "confidence": confidence,
        "mock": False
    }
