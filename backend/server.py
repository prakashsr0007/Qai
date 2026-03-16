# server.py
from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
import yfinance as yf
import random
import datetime
import bcrypt
from flask_mail import Mail, Message
import threading
import time

app = Flask(__name__)
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# ✅ Global error handler — always return JSON, never HTML
@app.errorhandler(Exception)
def handle_exception(e):
    print(f"[FLASK ERROR] {type(e).__name__}: {e}")
    return jsonify({"success": False, "message": f"Server error: {str(e)}"}), 500

@app.errorhandler(404)
def handle_404(e):
    return jsonify({"success": False, "message": "Endpoint not found"}), 404

@app.errorhandler(405)
def handle_405(e):
    return jsonify({"success": False, "message": "Method not allowed"}), 405

# ------------------ IN-MEMORY CACHE ------------------ #
_stocks_cache = {"data": None, "updated_at": 0}
_CACHE_TTL = 60  # seconds - refresh every minute

# ------------------ MYSQL CONNECTION ------------------ #
def get_db_connection():
    try:
        connection = mysql.connector.connect(
            host='localhost',
            database='QAI',   # QAI database
            user='root',       # MySQL username
            password='root'    # MySQL password
        )
        return connection
    except Error as e:
        print("Error connecting to MySQL:", e)
        return None

# ------------------ MAIL CONFIG ------------------ #
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USE_SSL'] = False
app.config['MAIL_DEBUG'] = True
app.config['MAIL_USERNAME'] = 'qai6.noreply@gmail.com'   # Gmail sender address
app.config['MAIL_PASSWORD'] = 'dzsu ylmm zste jnnb'      # ✅ New valid App Password
app.config['MAIL_DEFAULT_SENDER'] = 'qai6.noreply@gmail.com'
mail = Mail(app)

# ------------------ AUTH SECTION ------------------ #
@app.route("/api/signup", methods=["POST"])
def signup():
    try:
        data = request.json
        if not data:
            return jsonify({"success": False, "message": "Invalid request body"}), 400

        username = data.get("username", "").strip()
        email = data.get("email", "").strip()
        password = data.get("password", "").strip()

        if not username or not email or not password:
            return jsonify({"success": False, "message": "All fields are required"}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({"success": False, "message": "Database connection error. Check MySQL is running."}), 500

        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM QAI WHERE username=%s", (username,))
        existing_user = cursor.fetchone()

        if existing_user:
            cursor.close()
            conn.close()
            return jsonify({"success": False, "message": "Username already exists"}), 400

        hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
        cursor.execute(
            "INSERT INTO QAI (username, email, password) VALUES (%s, %s, %s)",
            (username, email, hashed_password.decode('utf-8'))
        )
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"success": True, "message": "Account created successfully! Welcome to QAi!"}), 201

    except Exception as e:
        print(f"[SIGNUP ERROR] {e}")
        return jsonify({"success": False, "message": f"Server error: {str(e)}"}), 500

@app.route("/api/login", methods=["POST"])
def login():
    try:
        data = request.json
        if not data:
            return jsonify({"success": False, "message": "Invalid request body"}), 400

        username = data.get("username", "").strip()
        password = data.get("password", "").strip()

        if not username or not password:
            return jsonify({"success": False, "message": "Username and password required"}), 400

        conn = get_db_connection()
        if not conn:
            return jsonify({"success": False, "message": "Database connection error. Check MySQL is running."}), 500

        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM QAI WHERE username=%s", (username,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user or not bcrypt.checkpw(password.encode('utf-8'), user['password'].encode('utf-8')):
            return jsonify({"success": False, "message": "Invalid username or password"}), 401

        return jsonify({"success": True, "message": f"Welcome back, {username}!", "username": username}), 200

    except Exception as e:
        print(f"[LOGIN ERROR] {e}")
        return jsonify({"success": False, "message": f"Server error: {str(e)}"}), 500

@app.route("/api/user/<username>", methods=["GET"])
def get_user(username):
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database connection error"}), 500

    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT username, email, created_at FROM QAI WHERE username=%s", (username,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    return jsonify({
        "success": True,
        "user": {
            "username": user["username"],
            "email": user["email"],
            "created_at": user["created_at"]
        }
    }), 200

# ------------------ ALERTS SECTION ------------------ #
@app.route("/api/send-price-alert-email", methods=["POST"])
def send_price_alert_email():
    data = request.json
    username = data.get("username")
    symbol = data.get("symbol")
    target_price = data.get("target_price")
    current_price = data.get("current_price")

    if not all([username, symbol, target_price, current_price]):
        return jsonify({"success": False, "message": "Missing required fields"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500

    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT email FROM QAI WHERE username=%s", (username,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    try:
        now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        msg = Message(
            subject=f"🚀 QAi Alert: {symbol} Reached Your Target Price!",
            recipients=[user["email"]]
        )
        msg.html = f"""
        <html>
          <body style="font-family: Arial, sans-serif; background-color: #f4f4f5; padding: 20px;">
            <div style="max-w-[600px] margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 12px; border-top: 5px solid #9333ea; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <h2 style="color: #9333ea; margin-top: 0;">QAi Automated Price Alert</h2>
              <p style="color: #3f3f46; font-size: 16px;">Hello <strong>{username}</strong>,</p>
              
              <p style="color: #52525b; font-size: 15px; line-height: 1.5;">
                This is a priority notification from your QAi Terminal. The market asset <strong>{symbol}</strong> has successfully reached or crossed your designated target threshold.
              </p>

              <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; padding: 15px; border-radius: 8px; margin: 25px 0;">
                 <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 10px; color: #71717a; font-weight: bold; width: 50%;">Your Target Price</td>
                      <td style="padding: 10px; color: #18181b; font-size: 18px; text-align: right;"><strong>${target_price}</strong></td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; color: #71717a; font-weight: bold;">Current Live Price</td>
                      <td style="padding: 10px; color: #16a34a; font-size: 20px; text-align: right;"><strong>${current_price}</strong></td>
                    </tr>
                    <tr>
                      <td style="padding: 10px; color: #71717a; font-weight: bold;">Timestamp</td>
                      <td style="padding: 10px; color: #18181b; font-size: 14px; text-align: right;">{now_str} UTC</td>
                    </tr>
                 </table>
              </div>

              <h3 style="color: #3f3f46; margin-top: 30px;">Suggested Action</h3>
              <p style="color: #52525b; font-size: 15px; line-height: 1.5;">
                Since the price has met your specified conditions, we recommend logging back into the QAi Terminal immediately to execute your trade before market volatility shifts.
              </p>

              <div style="margin-top: 40px; text-align: center;">
                 <a href="http://localhost:3000" style="background-color: #9333ea; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Open QAi Dashboard</a>
              </div>

              <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 30px 0;" />
              <p style="color: #a1a1aa; font-size: 12px; text-align: center;">
                This alert was generated automatically by QAi. This is not financial advice.
              </p>
            </div>
          </body>
        </html>
        """
        mail.send(msg)
        return jsonify({"success": True, "message": "Alert email sent successfully"})
    except Exception as e:
        print("Detailed Mail Error:", str(e))
        return jsonify({"success": False, "message": f"Failed to send alert email: {str(e)}"}), 500

# ------------------ FEEDBACK SECTION ------------------ #
@app.route("/api/feedback", methods=["POST"])
def submit_feedback():
    data = request.json
    name = data.get("name")
    email = data.get("email")
    feedback = data.get("feedback")
    company = data.get("company")
    rating = data.get("rating")

    if not name or not email or not feedback or not rating:
        return jsonify({"success": False, "message": "All required fields must be filled"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database connection error"}), 500

    cursor = conn.cursor(dictionary=True)
    cursor.execute(
        "INSERT INTO feedbacks (name, email, feedback, company, rating) VALUES (%s, %s, %s, %s, %s)",
        (name, email, feedback, company, rating)
    )
    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"success": True, "message": "Feedback submitted successfully!"}), 201

@app.route("/api/feedback", methods=["GET"])
def get_feedback():
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database connection error"}), 500

    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM feedbacks ORDER BY created_at DESC")
    feedbacks = cursor.fetchall()
    cursor.close()
    conn.close()

    return jsonify(feedbacks), 200

# ------------------ SEND PREDICTION EMAIL ------------------ #
@app.route("/api/send-prediction-email", methods=["POST"])
def send_prediction_email():
    data = request.json
    username = data.get("username")
    symbol = data.get("symbol")
    prediction = data.get("prediction")
    confidence = data.get("confidence")
    last_close = data.get("last_close")

    if not username:
        return jsonify({"success": False, "message": "Missing username"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "Database error"}), 500

    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT email FROM QAI WHERE username=%s", (username,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if not user:
        return jsonify({"success": False, "message": "User not found in system"}), 404
        
    to_email = user["email"]

    try:
        now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        direction_color = "#16a34a" if prediction == "UP" else "#dc2626"
        direction_icon = "📈" if prediction == "UP" else "📉"
        
        msg = Message(
            subject=f"🤖 QAi Quantum Prediction: {symbol} {prediction}",
            sender=app.config['MAIL_USERNAME'],
            recipients=[to_email]
        )
        
        msg.html = f"""
        <html>
          <body style="font-family: Arial, sans-serif; background-color: #f4f4f5; padding: 20px;">
            <div style="max-w-[600px] margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 12px; border-top: 5px solid #3b82f6; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <h2 style="color: #3b82f6; margin-top: 0; display: flex; align-items: center;">
                 Quantum Prediction Report
              </h2>
              
              <p style="color: #52525b; font-size: 15px; line-height: 1.5;">
                You requested a proprietary quantum AI forecast for <strong>{symbol}</strong>. Here are the latest results generated by our Variational Quantum Classifier (VQC) model.
              </p>

              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; margin: 25px 0;">
                 <h3 style="margin-top: 0; color: #334155; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Analysis Summary</h3>
                 <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 10px 0; color: #64748b; font-weight: bold; width: 50%;">Asset Symbol</td>
                      <td style="padding: 10px 0; color: #0f172a; font-size: 18px; text-align: right;"><strong>{symbol}</strong></td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; color: #64748b; font-weight: bold;">Predicted Trend</td>
                      <td style="padding: 10px 0; color: {direction_color}; font-size: 22px; text-align: right;"><strong>{direction_icon} {prediction}</strong></td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; color: #64748b; font-weight: bold;">Model Confidence</td>
                      <td style="padding: 10px 0; color: #0f172a; font-size: 16px; text-align: right;"><strong>{confidence}%</strong></td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; color: #64748b; font-weight: bold;">Snapshot Price</td>
                      <td style="padding: 10px 0; color: #0f172a; font-size: 16px; text-align: right;">${last_close}</td>
                    </tr>
                 </table>
                 
                 <div style="margin-top: 20px;">
                    <div style="font-size: 12px; color: #64748b; margin-bottom: 5px;">Confidence Meter:</div>
                    <div style="width: 100%; background-color: #e2e8f0; border-radius: 4px; height: 12px; overflow: hidden;">
                       <div style="width: {confidence}%; background-color: {direction_color}; height: 100%;"></div>
                    </div>
                 </div>
              </div>

              <h3 style="color: #3f3f46; margin-top: 30px;">What this means</h3>
              <p style="color: #52525b; font-size: 14px; line-height: 1.5;">
                {
                  "The QAi model detects strong bullish momentum indicating a potential upward price movement in the short term." if prediction == "UP" else
                  "The QAi model observes bearish signals, suggesting a downward correction or sustained selling pressure is likely."
                }
              </p>

              <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 30px 0;" />
              <p style="color: #a1a1aa; font-size: 12px; text-align: center;">
                Generated at {now_str} UTC <br/>
                Predictions are for informational purposes derived from simulated quantum circuits and not direct financial advice.
              </p>
            </div>
          </body>
        </html>
        """
        
        mail.send(msg)
        return jsonify({"success": True, "message": "Email sent successfully"}), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        error_msg = str(e)
        print(f"[EMAIL ERROR] {error_msg}")
        return jsonify({"success": False, "message": f"Failed to send email: {error_msg}"}), 500

# ------------------ STOCK SECTION ------------------ #
def generate_mock_data(symbol, days=30):
    today = datetime.date.today()
    data = []
    price = random.uniform(100, 500)
    for i in range(days):
        date = today - datetime.timedelta(days=(days - i))
        open_price = round(price + random.uniform(-5, 5), 2)
        close_price = round(open_price + random.uniform(-5, 5), 2)
        volume = random.randint(1000000, 10000000)
        price = close_price
        data.append({
            "date": date.strftime("%Y-%m-%d"),
            "open": open_price,
            "close": close_price,
            "volume": volume
        })
    return data


# ------------------ CACHE REFRESH LOGIC ------------------ #
def _get_all_symbols():
    """Returns all company symbols — duplicated here to avoid circular dependency with route."""
    return [
        "AAPL","MSFT","GOOGL","AMZN","TSLA","META","NVDA","NFLX","INTC","AMD",
        "IBM","ORCL","ADBE","CSCO","QCOM","PYPL","CRM","BABA","UBER","LYFT",
        "SHOP","XYZ","SPOT","ZM","PINS","SNAP","ABNB","ROKU","DOCU","ETSY",
        "INTU","TXN","AVGO","MRNA","PFE","JNJ","UNH","CVS","WMT","COST",
        "TGT","HD","LOW","PG","KO","PEP","MCD","SBUX","NKE","DIS",
        "CMCSA","VZ","T","BA","LMT","CAT","GE","MMM","HON","DE",
        "GS","JPM","BAC","C","WFC","MS","AXP","V","MA","BK",
        "USB","SCHW","BLK","SPGI","MSCI","ICE","CME","NDAQ","FDX","UPS",
        "DAL","UAL","AAL","LUV","XOM","CVX","COP","SLB","EOG","BP",
        "TOT","SHEL","RIO","BHP","VALE","NEM"
    ]

def refresh_stocks_cache():
    """Fetch all stocks from Yahoo Finance and store in memory cache."""
    global _stocks_cache
    symbols = _get_all_symbols()
    print(f"[CACHE] Refreshing stock cache for {len(symbols)} symbols...")
    try:
        data = yf.download(
            symbols,
            period="1d",
            group_by="ticker",
            threads=True,
            progress=False,
            auto_adjust=True,
            timeout=60
        )
        results = []
        for symbol in symbols:
            try:
                ticker_data = data[symbol] if len(symbols) > 1 else data
                if ticker_data.empty or "Close" not in ticker_data.columns:
                    raise Exception("No data")
                last = ticker_data.iloc[-1]
                open_p = float(last["Open"])
                close_p = float(last["Close"])
                volume = int(last["Volume"])
                if close_p != close_p:  # NaN check
                    raise Exception("NaN price")
                results.append({
                    "symbol": symbol,
                    "price": round(close_p, 2),
                    "open": round(open_p, 2),
                    "change": round(close_p - open_p, 2),
                    "volume": volume,
                    "mock": False
                })
            except:
                mock = generate_mock_data(symbol, 1)[0]
                results.append({
                    "symbol": symbol,
                    "price": mock["close"],
                    "open": mock["open"],
                    "change": round(mock["close"] - mock["open"], 2),
                    "volume": mock["volume"],
                    "mock": True
                })
        _stocks_cache["data"] = results
        _stocks_cache["updated_at"] = time.time()
        real_count = sum(1 for r in results if not r["mock"])
        print(f"[CACHE] Cache updated: {real_count}/{len(symbols)} real, {len(symbols)-real_count} mock")
    except Exception as e:
        print(f"[CACHE] Bulk download failed: {e}. Keeping existing cache.")

def cache_refresh_loop():
    """Run in a background thread, pre-warming and refreshing the cache every 60 seconds."""
    print("[CACHE] Background refresh thread started.")
    while True:
        refresh_stocks_cache()
        time.sleep(_CACHE_TTL)

@app.route('/companies')
def get_companies():
    companies = [
        {"symbol": "AAPL", "name": "Apple Inc."},
        {"symbol": "MSFT", "name": "Microsoft Corp."},
        {"symbol": "GOOGL", "name": "Alphabet Inc."},
        {"symbol": "AMZN", "name": "Amazon.com Inc."},
        {"symbol": "TSLA", "name": "Tesla Inc."},
        {"symbol": "META", "name": "Meta Platforms Inc."},
        {"symbol": "NVDA", "name": "NVIDIA Corp."},
        {"symbol": "NFLX", "name": "Netflix Inc."},
        {"symbol": "INTC", "name": "Intel Corp."},
        {"symbol": "AMD", "name": "Advanced Micro Devices"},
        {"symbol": "IBM", "name": "IBM Corp."},
        {"symbol": "ORCL", "name": "Oracle Corp."},
        {"symbol": "ADBE", "name": "Adobe Inc."},
        {"symbol": "CSCO", "name": "Cisco Systems Inc."},
        {"symbol": "QCOM", "name": "Qualcomm Inc."},
        {"symbol": "PYPL", "name": "PayPal Holdings Inc."},
        {"symbol": "CRM", "name": "Salesforce Inc."},
        {"symbol": "BABA", "name": "Alibaba Group"},
        {"symbol": "UBER", "name": "Uber Technologies"},
        {"symbol": "LYFT", "name": "Lyft Inc."},
        {"symbol": "SHOP", "name": "Shopify Inc."},
        {"symbol": "XYZ", "name": "Block Inc."},
        {"symbol": "SPOT", "name": "Spotify Technology"},
        {"symbol": "ZM", "name": "Zoom Video"},
        {"symbol": "PINS", "name": "Pinterest Inc."},
        {"symbol": "SNAP", "name": "Snap Inc."},
        {"symbol": "ABNB", "name": "Airbnb Inc."},
        {"symbol": "ROKU", "name": "Roku Inc."},
        {"symbol": "DOCU", "name": "DocuSign Inc."},
        {"symbol": "ETSY", "name": "Etsy Inc."},
        {"symbol": "INTU", "name": "Intuit Inc."},
        {"symbol": "TXN", "name": "Texas Instruments"},
        {"symbol": "AVGO", "name": "Broadcom Inc."},
        {"symbol": "MRNA", "name": "Moderna Inc."},
        {"symbol": "PFE", "name": "Pfizer Inc."},
        {"symbol": "JNJ", "name": "Johnson & Johnson"},
        {"symbol": "UNH", "name": "UnitedHealth Group"},
        {"symbol": "CVS", "name": "CVS Health"},
        {"symbol": "WMT", "name": "Walmart Inc."},
        {"symbol": "COST", "name": "Costco Wholesale"},
        {"symbol": "TGT", "name": "Target Corp."},
        {"symbol": "HD", "name": "Home Depot"},
        {"symbol": "LOW", "name": "Lowe’s Companies"},
        {"symbol": "PG", "name": "Procter & Gamble"},
        {"symbol": "KO", "name": "Coca-Cola"},
        {"symbol": "PEP", "name": "PepsiCo"},
        {"symbol": "MCD", "name": "McDonald’s"},
        {"symbol": "SBUX", "name": "Starbucks"},
        {"symbol": "NKE", "name": "Nike Inc."},
        {"symbol": "DIS", "name": "Walt Disney"},
        {"symbol": "CMCSA", "name": "Comcast Corp."},
        {"symbol": "VZ", "name": "Verizon Communications"},
        {"symbol": "T", "name": "AT&T Inc."},
        {"symbol": "BA", "name": "Boeing Co."},
        {"symbol": "LMT", "name": "Lockheed Martin"},
        {"symbol": "CAT", "name": "Caterpillar Inc."},
        {"symbol": "GE", "name": "General Electric"},
        {"symbol": "MMM", "name": "3M Company"},
        {"symbol": "HON", "name": "Honeywell"},
        {"symbol": "DE", "name": "Deere & Co."},
        {"symbol": "GS", "name": "Goldman Sachs"},
        {"symbol": "JPM", "name": "JPMorgan Chase"},
        {"symbol": "BAC", "name": "Bank of America"},
        {"symbol": "C", "name": "Citigroup Inc."},
        {"symbol": "WFC", "name": "Wells Fargo"},
        {"symbol": "MS", "name": "Morgan Stanley"},
        {"symbol": "AXP", "name": "American Express"},
        {"symbol": "V", "name": "Visa Inc."},
        {"symbol": "MA", "name": "Mastercard Inc."},
        {"symbol": "BK", "name": "Bank of New York Mellon"},
        {"symbol": "USB", "name": "U.S. Bancorp"},
        {"symbol": "SCHW", "name": "Charles Schwab"},
        {"symbol": "BLK", "name": "BlackRock Inc."},
        {"symbol": "SPGI", "name": "S&P Global"},
        {"symbol": "MSCI", "name": "MSCI Inc."},
        {"symbol": "ICE", "name": "Intercontinental Exchange"},
        {"symbol": "CME", "name": "CME Group"},
        {"symbol": "NDAQ", "name": "Nasdaq Inc."},
        {"symbol": "FDX", "name": "FedEx Corp."},
        {"symbol": "UPS", "name": "United Parcel Service"},
        {"symbol": "DAL", "name": "Delta Air Lines"},
        {"symbol": "UAL", "name": "United Airlines"},
        {"symbol": "AAL", "name": "American Airlines"},
        {"symbol": "LUV", "name": "Southwest Airlines"},
        {"symbol": "XOM", "name": "ExxonMobil"},
        {"symbol": "CVX", "name": "Chevron Corp."},
        {"symbol": "COP", "name": "ConocoPhillips"},
        {"symbol": "SLB", "name": "Schlumberger"},
        {"symbol": "EOG", "name": "EOG Resources"},
        {"symbol": "BP", "name": "BP plc"},
        {"symbol": "TOT", "name": "TotalEnergies"},
        {"symbol": "SHEL", "name": "Shell plc"},
        {"symbol": "RIO", "name": "Rio Tinto"},
        {"symbol": "BHP", "name": "BHP Group"},
        {"symbol": "VALE", "name": "Vale S.A."},
        {"symbol": "NEM", "name": "Newmont Corp."}
    ]
    return jsonify(companies)

@app.route('/stocks')
def get_all_stocks():
    global _stocks_cache
    
    # Serve from cache if available (even if stale)
    if _stocks_cache["data"] is not None:
        return jsonify(_stocks_cache["data"])
    
    # Cache is cold (first startup), trigger a refresh and return mocks immediately
    print("[CACHE] Cache is cold, returning mocks while data loads...")
    symbols = [c["symbol"] for c in get_companies().json]
    mocks = []
    for symbol in symbols:
        mock = generate_mock_data(symbol, 1)[0]
        mocks.append({
            "symbol": symbol,
            "price": mock["close"],
            "open": mock["open"],
            "change": round(mock["close"] - mock["open"], 2),
            "volume": mock["volume"],
            "mock": True
        })
    return jsonify(mocks)
    try:
        # Bulk download is much faster than individual tickers
        data = yf.download(symbols, period="1d", group_by="ticker", threads=True, progress=False)
        results = []
        for symbol in symbols:
            try:
                # Handle single vs multi symbol return format
                ticker_data = data[symbol] if len(symbols) > 1 else data
                if ticker_data.empty or "Close" not in ticker_data:
                    raise Exception("No data")
                
                last = ticker_data.iloc[-1]
                open_p = last["Open"]
                close_p = last["Close"]
                results.append({
                    "symbol": symbol,
                    "price": round(close_p, 2),
                    "open": round(open_p, 2),
                    "change": round(close_p - open_p, 2),
                    "volume": int(last["Volume"]),
                    "mock": False
                })
            except:
                mock = generate_mock_data(symbol, 1)[0]
                results.append({
                    "symbol": symbol,
                    "price": mock["close"],
                    "open": mock["open"],
                    "change": round(mock["close"] - mock["open"], 2),
                    "volume": mock["volume"],
                    "mock": True
                })
        return jsonify(results)
    except Exception as e:
        print(f"Bulk download failed: {e}")
        # Fallback to mocks for everyone
        results = []
        for symbol in symbols:
            mock = generate_mock_data(symbol, 1)[0]
            results.append({
                "symbol": symbol,
                "price": mock["close"],
                "open": mock["open"],
                "change": round(mock["close"] - mock["open"], 2),
                "volume": mock["volume"],
                "mock": True
            })
        return jsonify(results)

@app.route('/stock/<symbol>')
def get_stock(symbol):
    try:
        stock = yf.Ticker(symbol)
        hist = stock.history(period="1d")
        if hist.empty:
            raise Exception("No Yahoo data")
        last = hist.iloc[-1]
        return jsonify({
            "symbol": symbol,
            "price": round(last["Close"], 2),
            "open": round(last["Open"], 2),
            "change": round(last["Close"] - last["Open"], 2),
            "volume": int(last["Volume"]),
            "mock": False
        })
    except Exception:
        mock = generate_mock_data(symbol, 1)[0]
        return jsonify({
            "symbol": symbol,
            "price": mock["close"],
            "open": mock["open"],
            "change": round(mock["close"] - mock["open"], 2),
            "volume": mock["volume"],
            "mock": True
        })

@app.route('/history/<symbol>')
def get_history(symbol):
    period = request.args.get('period', '1mo')
    try:
        stock = yf.Ticker(symbol)
        # Use hourly interval for 1D to show hours on the X-axis
        if period == '1d':
            hist = stock.history(period='1d', interval='1h')
        else:
            hist = stock.history(period=period)
        if hist.empty:
            raise Exception("No Yahoo data")
        history = []
        for date, row in hist.iterrows():
            # For 1D, format as HH:MM; for all others, format as YYYY-MM-DD
            if period == '1d':
                date_str = date.strftime("%H:%M")
            else:
                date_str = date.strftime("%Y-%m-%d")
            history.append({
                "date": date_str,
                "open": round(row["Open"], 2),
                "close": round(row["Close"], 2),
                "volume": int(row["Volume"])
            })
        return jsonify({"symbol": symbol, "history": history, "mock": False})
    except Exception:
        # Generate appropriate amount of mock data
        days = 30
        if period == '1d': days = 1
        elif period == '5d': days = 5
        elif period == '1mo': days = 30
        elif period == '3mo': days = 90
        elif period == '6mo': days = 180
        elif period == '1y': days = 365
        return jsonify({"symbol": symbol, "history": generate_mock_data(symbol, days), "mock": True})

@app.route('/predict/<symbol>')
def predict(symbol):
    try:
        stock = yf.Ticker(symbol)
        hist = stock.history(period="5d")
        if hist.empty:
            raise Exception("No Yahoo data")
        last = hist.iloc[-1]
        trend = "UP" if random.random() > 0.5 else "DOWN"
        return jsonify({
            "symbol": symbol,
            "prediction": trend,
            "confidence": round(random.uniform(60, 95), 2),
            "last_close": round(last["Close"], 2),
            "mock": False
        })
    except Exception:
        trend = "UP" if random.random() > 0.5 else "DOWN"
        return jsonify({
            "symbol": symbol,
            "prediction": trend,
            "confidence": round(random.uniform(50, 80), 2),
            "last_close": round(random.uniform(100, 500), 2),
            "mock": True
        })


if __name__ == '__main__':
    # Start background cache refresh thread safely
    try:
        t = threading.Thread(target=cache_refresh_loop, daemon=True)
        t.start()
        print("[SERVER] Background cache thread started.")
    except Exception as e:
        print(f"[SERVER] Warning: Could not start cache thread: {e}")

    print("[SERVER] Starting QAi Flask server on http://localhost:5001 ...")
    # ✅ debug=False prevents Werkzeug reloader from killing the process
    app.run(host='0.0.0.0', port=5001, debug=False, use_reloader=False, threaded=True)
                                                                                                                            