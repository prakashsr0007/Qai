import React, { useEffect, useState, useRef } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import Login from "./Login";
import Footer from "./Footer";
import Feedback from "./Feedback";
import AlertModal from "./AlertModal";
import Profile from "./Profile";
import Navbar from "./Navbar";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  ReferenceLine,
} from "recharts";

const LOGO_MAP = {
  AAPL: "https://logo.clearbit.com/apple.com",
  MSFT: "https://logo.clearbit.com/microsoft.com",
  GOOGL: "https://logo.clearbit.com/abc.xyz",
  AMZN: "https://logo.clearbit.com/amazon.com",
  TSLA: "https://logo.clearbit.com/tesla.com",
  NVDA: "https://logo.clearbit.com/nvidia.com",
  META: "https://logo.clearbit.com/meta.com",
  BABA: "https://logo.clearbit.com/alibaba.com",
  JPM: "https://logo.clearbit.com/jpmorganchase.com",
  V: "https://logo.clearbit.com/visa.com",
};

// ✅ Custom tooltip for bar chart
const CustomBarTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    const change = (d.price - d.open).toFixed(2);
    return (
      <div className="bg-gray-800 text-white p-2 rounded shadow">
        <div className="font-semibold">{d.symbol}</div>
        <div>Price: ${d.price}</div>
        <div className={change >= 0 ? "text-green-400" : "text-red-400"}>
          Change: {change}
        </div>
      </div>
    );
  }
  return null;
};


// Home Component
function Home() {
  return (
    <div style={{ background: "#0d1117", minHeight: "100vh", color: "white" }}>
      {/* Welcome Message */}
      <div style={{ textAlign: "center", padding: "10px" }}>
        <h1 style={{ fontSize: "2.5rem", color: "#a855f7" }}></h1>
        <p style={{ marginTop: "10px", fontSize: "1.2rem", color: "#d1d5db" }}>

        </p>
      </div>

      {/* Bootstrap Carousel with Autoplay */}
      <div
        id="carouselExampleAutoplaying"
        className="carousel slide"
        data-bs-ride="carousel"
        data-bs-interval="2000" // ✅ autoplay every 2 seconds
      >
        <div className="carousel-inner">
          <div className="carousel-item active">
            <img
              src="/img/q1_new.png"
              className="d-block w-100"
              alt="Stock Bull"
              style={{ height: "600px", objectFit: "cover" }}
            />
          </div>
          <div className="carousel-item">
            <img
              src="/img/q2_new.png"
              className="d-block w-100"
              alt="Quantum Terminal"
              style={{ height: "600px", objectFit: "cover" }}
            />
          </div>
          <div className="carousel-item">
            <img
              src="/img/q4_new.png"
              className="d-block w-100"
              alt="Finance Network"
              style={{ height: "600px", objectFit: "cover" }}
            />
          </div>
        </div>

        {/* Prev/Next Buttons */}
        <button
          className="carousel-control-prev"
          type="button"
          data-bs-target="#carouselExampleAutoplaying"
          data-bs-slide="prev"
        >
          <span className="carousel-control-prev-icon" aria-hidden="true"></span>
          <span className="visually-hidden">Previous</span>
        </button>
        <button
          className="carousel-control-next"
          type="button"
          data-bs-target="#carouselExampleAutoplaying"
          data-bs-slide="next"
        >
          <span className="carousel-control-next-icon" aria-hidden="true"></span>
          <span className="visually-hidden">Next</span>
        </button>
      </div>



    </div>
  );
}
function App() {
  // ✅ Restore user from localStorage on page refresh
  const [user, setUser] = useState(() => {
    return localStorage.getItem("qai_user") || null;
  });

  // ✅ Save user on login
  const handleLogin = (username) => {
    localStorage.setItem("qai_user", username);
    setUser(username);
  };

  // ✅ Clear user on logout
  const handleLogout = () => {
    localStorage.removeItem("qai_user");
    setUser(null);
  };

  // ✅ Global Alert State
  const [globalAlert, setGlobalAlert] = useState({ show: false, message: "", type: "info" });

  const triggerAlert = (message, type = "info") => {
    setGlobalAlert({ show: true, message, type });
  };

  return (
    <Router>
      {!user ? (
        <Routes>
          <Route
            path="/"
            element={<Login onLogin={handleLogin} onAlert={triggerAlert} />}
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      ) : (
        <>
          <Navbar onLogout={handleLogout} />
          <Routes>
            <Route path="/home" element={<Home />} />
            <Route path="/dashboard" element={<QuantumStockDashboard />} />
            <Route path="/feedback" element={<Feedback onAlert={triggerAlert} />} />
            <Route path="/profile" element={<Profile username={user} />} />
            <Route path="*" element={<Navigate to="/home" />} />
          </Routes>
        </>
      )}
      <Footer />

      {/* ✅ Global Alert Modal */}
      {globalAlert.show && (
        <AlertModal
          message={globalAlert.message}
          type={globalAlert.type}
          onClose={() => setGlobalAlert({ ...globalAlert, show: false })}
        />
      )}
    </Router>
  );
}

// keep QuantumStockDashboard definition here ...

export default App;  // ✅ keep at bottom


function QuantumStockDashboard({ pollInterval = 30000 }) {
  const [companies, setCompanies] = useState([]); // ✅ will come from backend
  const [query, setQuery] = useState("");
  const [marketData, setMarketData] = useState({});
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [historyData, setHistoryData] = useState([]);
  const [timeframe, setTimeframe] = useState("1M"); // ✅ Timeframe state
  const [top7, setTop7] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loserboard, setLoserboard] = useState([]); // ✅ Loserboard state
  const [showPredictPage, setShowPredictPage] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [predictError, setPredictError] = useState(null);
  const [clock, setClock] = useState(new Date());

  // ✅ Custom Modal States for Email
  const [emailStatus, setEmailStatus] = useState({ loading: false, message: "", type: "" });

  const [selectedCompanies, setSelectedCompanies] = useState([]); // ✅ sidebar selections

  // ✅ Target Price Alert States
  const [priceAlerts, setPriceAlerts] = useState(() => {
    const saved = localStorage.getItem("qai_price_alerts");
    return saved ? JSON.parse(saved) : {};
  });
  const [targetPriceInput, setTargetPriceInput] = useState("");

  const intervalRef = useRef(null);
  const historyIntervalRef = useRef(null);

  // ✅ Fetch companies list from backend
  useEffect(() => {
    async function loadCompanies() {
      try {
        const res = await fetch("http://localhost:5001/companies");
        const data = await res.json();
        setCompanies(data);
      } catch (err) {
        console.error("Failed to load companies:", err);
      }
    }
    loadCompanies();
  }, []);

  // Fetch snapshot
  async function fetchStock(symbol) {
    try {
      const res = await fetch(`http://localhost:5001/stock/${symbol}`);
      return await res.json();
    } catch {
      return null;
    }
  }

  // Fetch history
  async function fetchHistory(symbol, period = "1mo") {
    try {
      const res = await fetch(`http://localhost:5001/history/${symbol}?period=${period}`);
      const data = await res.json();
      return data.history || [];
    } catch {
      return [];
    }
  }

  // Helper to map UI timeframe to Yahoo period
  const getPeriodParams = (tf) => {
    switch (tf) {
      case "1D": return "1d";
      case "1W": return "5d";
      case "1M": return "1mo";
      case "3M": return "3mo";
      case "6M": return "6mo";
      case "1Y": return "1y";
      default: return "1mo";
    }
  };

  // Select company for history/prediction
  const selectSymbol = async (sym) => {
    setSelectedSymbol(sym);
    setHistoryData(await fetchHistory(sym, getPeriodParams(timeframe)));
  };

  // Refetch history when timeframe changes
  useEffect(() => {
    if (selectedSymbol) {
      selectSymbol(selectedSymbol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe]);

  // Init market data
  useEffect(() => {
    if (!companies.length) return;
    async function init() {
      try {
        const res = await fetch("http://localhost:5001/stocks");
        const data = await res.json();
        const initial = {};
        data.forEach(s => {
          initial[s.symbol] = s;
        });
        setMarketData(initial);
      } catch (err) {
        console.error("Failed to init market data:", err);
      }
    }
    init();
  }, [companies]);

  // Poll updates and check price alerts
  useEffect(() => {
    if (!companies.length) return;
    async function poll() {
      try {
        const res = await fetch("http://localhost:5001/stocks");
        const data = await res.json();

        const updated = {};
        let alertsToUpdate = { ...priceAlerts };
        let alertsChanged = false;

        data.forEach(s => {
          updated[s.symbol] = s;

          // ✅ Check if there is an active alert for this symbol
          const alertInfo = alertsToUpdate[s.symbol];
          if (alertInfo && alertInfo.active) {
            const currentPrice = s.price;
            const target = alertInfo.targetValue;
            let triggered = false;

            if (alertInfo.isDropAlert && currentPrice <= target) {
              triggered = true;
            } else if (!alertInfo.isDropAlert && currentPrice >= target) {
              triggered = true;
            }

            if (triggered) {
              const loggedInUser = localStorage.getItem("qai_user");
              if (loggedInUser) {
                fetch("http://localhost:5001/api/send-price-alert-email", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    username: loggedInUser,
                    symbol: s.symbol,
                    target_price: target,
                    current_price: currentPrice
                  })
                }).catch(err => console.error("Alert email trigger failed:", err));
              }
              alertsToUpdate[s.symbol].active = false;
              alertsChanged = true;
            }
          }
        });

        setMarketData(updated);

        if (alertsChanged) {
          setPriceAlerts(alertsToUpdate);
          localStorage.setItem("qai_price_alerts", JSON.stringify(alertsToUpdate));
        }
      } catch (err) {
        console.error("Poll failed:", err);
      }
    }
    intervalRef.current = setInterval(poll, pollInterval);
    return () => clearInterval(intervalRef.current);
  }, [pollInterval, companies, priceAlerts]);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Leaderboard & Loserboard
  useEffect(() => {
    const entries = Object.values(marketData);
    if (!entries.length) return;
    const sorted = [...entries].sort((a, b) => b.change - a.change); // sort by raw change or % change, assuming change is raw.
    setTop7(sorted.slice(0, 7));
    setLeaderboard(sorted.slice(0, 5)); // top 5 gainers
    setLoserboard([...sorted].reverse().slice(0, 5)); // top 5 losers
  }, [marketData]);

  // Auto refresh history
  useEffect(() => {
    if (!selectedSymbol) return;
    async function loadHistory() {
      setHistoryData(await fetchHistory(selectedSymbol, getPeriodParams(timeframe)));
    }
    loadHistory();
    if (historyIntervalRef.current) clearInterval(historyIntervalRef.current);
    historyIntervalRef.current = setInterval(loadHistory, 5 * 60 * 1000);
    return () => clearInterval(historyIntervalRef.current);
  }, [selectedSymbol, timeframe]);

  // Prediction loader
  useEffect(() => {
    if (!showPredictPage || !selectedSymbol) return;
    let cancelled = false;
    async function loadPrediction() {
      setPredictLoading(true);
      setPredictError(null);
      setPrediction(null);
      try {
        const res = await fetch(`http://localhost:5001/predict/${selectedSymbol}`);
        const data = await res.json();
        if (!cancelled) setPrediction(data);
      } catch {
        if (!cancelled) setPredictError("Failed to fetch prediction");
      } finally {
        if (!cancelled) setPredictLoading(false);
      }
    }
    loadPrediction();
    return () => {
      cancelled = true;
    };
  }, [showPredictPage, selectedSymbol]);

  // Search
  function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    selectSymbol(query.trim().toUpperCase());
    setQuery("");
  }

  // ✅ Target Price Toggles
  useEffect(() => {
    if (showPredictPage && selectedSymbol) {
      const existingAlert = priceAlerts[selectedSymbol];
      setTargetPriceInput(existingAlert ? existingAlert.targetValue : "");
    }
  }, [showPredictPage, selectedSymbol, priceAlerts]);

  const togglePriceAlert = () => {
    if (!selectedSymbol || !marketData[selectedSymbol]) return;

    const targetVal = parseFloat(targetPriceInput);
    if (isNaN(targetVal)) {
      alert("Please enter a valid target price number.");
      return;
    }

    const currentPrice = marketData[selectedSymbol].price;
    const isDropAlert = targetVal < currentPrice;

    const newAlerts = { ...priceAlerts };

    // Toggle logic
    if (newAlerts[selectedSymbol]?.active) {
      newAlerts[selectedSymbol].active = false;
    } else {
      newAlerts[selectedSymbol] = {
        targetValue: targetVal,
        active: true,
        isDropAlert: isDropAlert
      };
    }

    setPriceAlerts(newAlerts);
    localStorage.setItem("qai_price_alerts", JSON.stringify(newAlerts));
  };

  // Sidebar selection logic
  const toggleCompanySelection = (sym) => {
    if (selectedCompanies.includes(sym)) {
      setSelectedCompanies(selectedCompanies.filter((s) => s !== sym));
    } else {
      if (selectedCompanies.length < 7) {
        setSelectedCompanies([...selectedCompanies, sym]);
      } else {
        alert("You can only select up to 7 companies.");
      }
    }
  };

  const deselectAll = () => {
    setSelectedCompanies([]);
  };

  // -----------------------
  // Prediction Page - Email Logic
  // -----------------------
  const sendPredictionEmail = async () => {
    if (!prediction) return;

    const loggedInUser = localStorage.getItem("qai_user");
    if (!loggedInUser) {
      setEmailStatus({ loading: false, message: "⚠️ You must be logged in to send emails.", type: "error" });
      return;
    }

    setEmailStatus({ loading: true, message: "Sending your prediction...", type: "info" });

    try {
      const res = await fetch("http://localhost:5001/api/send-prediction-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loggedInUser,
          symbol: selectedSymbol,
          prediction: prediction.prediction,
          confidence: prediction.confidence,
          last_close: prediction.last_close
        })
      });
      const data = await res.json();
      if (data.success) {
        setEmailStatus({ loading: false, message: "✅ Prediction sent to your email!", type: "success" });
        setTimeout(() => setEmailStatus({ loading: false, message: "", type: "" }), 5000);
      } else {
        setEmailStatus({ loading: false, message: "⚠️ " + data.message, type: "error" });
      }
    } catch (err) {
      setEmailStatus({ loading: false, message: "⚠️ Error sending email", type: "error" });
    }
  };

  // -----------------------
  // Prediction Page
  // -----------------------
  if (showPredictPage) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-6 flex flex-col items-center text-white">
        <header className="w-full max-w-[1200px] flex items-center justify-between mb-8">
          <h1 className="text-6xl font-extrabold tracking-wide text-purple-400">QAi</h1>
          <button
            onClick={() => setShowPredictPage(false)}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
          >
            ← Back
          </button>
        </header>

        <div className="w-full max-w-[700px] bg-gray-900 rounded-2xl p-6 border border-gray-700">
          <h2 className="text-xl font-semibold mb-4">
            Prediction • <span className="text-purple-300">{selectedSymbol}</span>
          </h2>

          {predictLoading && <div className="text-gray-300">Running quantum VQC…</div>}
          {predictError && <div className="text-red-400">{predictError}</div>}

          {prediction && (
            <div className="space-y-3">
              <div className="text-2xl">
                Result:{" "}
                <span
                  className={
                    prediction.prediction === "UP" ? "text-green-400" : "text-red-400"
                  }
                >
                  {prediction.prediction === "UP" ? "▲ UP" : "▼ DOWN"}
                </span>
              </div>
              <div className="text-gray-300">
                Confidence: <span className="font-semibold">{prediction.confidence}%</span>
              </div>
              <div className="text-sm text-gray-400">Last Close: ${prediction.last_close}</div>
              {prediction.mock && (
                <div className="text-xs text-yellow-400">⚠ Using mock prediction data</div>
              )}

              {/* ✅ Direct Send Email Button */}
              <div className="mt-4">
                <button
                  onClick={sendPredictionEmail}
                  disabled={emailStatus.loading}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors w-full sm:w-auto flex items-center justify-center disabled:opacity-50"
                >
                  {emailStatus.loading ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  ) : (
                    "✉️ Send Prediction to Email"
                  )}
                </button>
                {emailStatus.message && (
                  <div className={`text-sm mt-3 font-medium ${emailStatus.type === "success" ? "text-green-400" :
                    emailStatus.type === "error" ? "text-red-400" : "text-blue-400"
                    }`}>
                    {emailStatus.message}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ✅ New Target Price Feature */}
          <div className="mt-8 pt-6 border-t border-gray-700">
            <h3 className="text-lg font-semibold mb-3">Set Target Buy Price Alert</h3>
            <p className="text-sm text-gray-400 mb-4">
              Enter your target price. If the live stock price reaches this value, QAi will automatically email your account as a reminder!
            </p>
            <div className="flex items-center gap-4">
              <input
                type="number"
                placeholder="e.g. 150.50"
                value={targetPriceInput}
                onChange={(e) => setTargetPriceInput(e.target.value)}
                className="bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 max-w-[150px]"
              />

              {/* Toggle Button */}
              <button
                onClick={togglePriceAlert}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${priceAlerts[selectedSymbol]?.active ? 'bg-green-500' : 'bg-gray-600'
                  }`}
              >
                <span className="sr-only">Toggle Alert</span>
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${priceAlerts[selectedSymbol]?.active ? 'translate-x-7' : 'translate-x-1'
                    }`}
                />
              </button>
              <span className="text-sm font-medium">
                {priceAlerts[selectedSymbol]?.active ? 'Alert ON' : 'Alert OFF'}
              </span>
            </div>
            {priceAlerts[selectedSymbol]?.active && (
              <div className="mt-3 text-sm text-green-400">
                QAi is monitoring {selectedSymbol} for a target of ${priceAlerts[selectedSymbol].targetValue}.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -----------------------
  // Dashboard
  // -----------------------
  // -----------------------
  // Dashboard
  // -----------------------
  const getCompanyName = (sym) => {
    const c = companies.find(comp => comp.symbol === sym);
    return c ? c.name : sym;
  };

  const isMockActive = Object.values(marketData).some(s => s.mock);

  // Market hours: Mon–Fri, 9:00 AM – 3:30 PM IST (UTC+5:30)
  const getMarketStatus = () => {
    const now = new Date();
    // Convert to IST
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const istTime = new Date(utcMs + 5.5 * 3600000);
    const day = istTime.getDay(); // 0=Sun, 6=Sat
    const h = istTime.getHours();
    const m = istTime.getMinutes();
    const totalMin = h * 60 + m;
    const isWeekday = day >= 1 && day <= 5;
    const isMarketOpen = totalMin >= 540 && totalMin < 930; // 9:00 AM = 540, 3:30 PM = 930
    if (isWeekday && isMarketOpen && !isMockActive) return 'live';
    if (isWeekday && totalMin < 540) return 'pre';
    if (isWeekday && totalMin >= 930) return 'post';
    return 'weekend';
  };
  const marketStatus = getMarketStatus();

  const statusConfig = {
    live: { bg: 'bg-emerald-900/20', text: 'text-emerald-400', msg: '⚡ Live Real-time Market Data Active  •  NSE/BSE Open (Mon–Fri 9:00 AM – 3:30 PM IST)' },
    pre: { bg: 'bg-blue-900/20', text: 'text-blue-400', msg: '🕘 Pre-Market Session  •  Market opens at 9:00 AM IST  —  Showing last closing prices' },
    post: { bg: 'bg-violet-900/20', text: 'text-violet-400', msg: '🔔 After-Market Hours  •  Market closed at 3:30 PM IST  —  Prices reflect today\'s closing data' },
    weekend: { bg: 'bg-gray-800/40', text: 'text-gray-400', msg: '📅 Weekend  •  Markets are closed  —  Prices reflect last Friday\'s closing data' },
  };
  // Override to amber/mock if data is simulated
  const statusBar = isMockActive
    ? { bg: 'bg-amber-900/20', text: 'text-amber-400', msg: '⚠️ Simulated Data Active (Market Closed or API Limit Reached)' }
    : statusConfig[marketStatus];

  return (
    <div className="min-h-screen bg-[#0f172a] text-gray-200 flex flex-col">
      {/* Global Data Status Bar */}
      <div className={`w-full py-1 px-6 text-center text-xs font-bold uppercase tracking-widest border-b border-gray-800 ${statusBar.bg} ${statusBar.text}`}>
        {statusBar.msg}
      </div>

      <div className="max-w-[1600px] w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow">

        {/* --- LEFT SIDEBAR (Company Selection) --- */}
        <aside className="col-span-1 lg:col-span-3 bg-[#1e293b] rounded-2xl p-4 border border-gray-800 flex flex-col shadow-xl h-[800px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies..."
            className="w-full bg-[#0f172a] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-purple-500 mb-4"
          />
          <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
            {companies
              .filter(c => c.symbol.toLowerCase().includes(query.toLowerCase()) || c.name.toLowerCase().includes(query.toLowerCase()))
              .map((c) => (
                <div
                  key={c.symbol}
                  className="flex items-center gap-3 cursor-pointer hover:bg-gray-800 p-2 rounded-lg transition-colors text-sm"
                  onClick={() => selectSymbol(c.symbol)}
                >
                  <input
                    type="checkbox"
                    checked={selectedCompanies.includes(c.symbol)}
                    onChange={(e) => {
                      e.stopPropagation(); // prevent selectSymbol trigger
                      toggleCompanySelection(c.symbol);
                    }}
                    className="accent-purple-500 w-4 h-4 cursor-pointer"
                  />
                  <span
                    className={`flex-1 truncate ${selectedSymbol === c.symbol ? 'text-purple-400 font-bold' : ''}`}
                    title={`${c.name} (${c.symbol})`}
                  >
                    {c.name} ({c.symbol})
                  </span>
                  {marketData[c.symbol]?.mock && (
                    <span className="text-[10px] bg-red-900/40 text-red-400 px-1.5 py-0.5 rounded border border-red-500/30 font-bold">MOCK</span>
                  )}
                </div>
              ))}
          </div>
          {selectedCompanies.length > 0 && (
            <button
              onClick={deselectAll}
              className="mt-4 w-full py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-semibold rounded-lg transition-colors"
            >
              Deselect All
            </button>
          )}
        </aside>

        {/* --- MAIN CONTENT (Charts) --- */}
        <main className="col-span-1 lg:col-span-6 flex flex-col gap-6">

          {/* Selected Companies Performance Bar Chart */}
          <div className="bg-[#1e293b] rounded-2xl p-4 border border-gray-800 shadow-xl h-[280px] flex flex-col">
            <h3 className="text-center text-sm font-medium text-green-400 mb-2 tracking-wide">Selected Companies Performance</h3>
            <div className="flex-1 -ml-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={Object.values(marketData).filter((d) =>
                    selectedCompanies.includes(d.symbol)
                  )}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <XAxis dataKey="symbol" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#475569" fontSize={12} domain={["auto", "auto"]} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomBarTooltip />} cursor={{ fill: '#334155' }} />
                  <ReferenceLine y={0} stroke="#475569" />
                  <Bar
                    dataKey={(d) => d.price - d.open}
                    onClick={(d) => selectSymbol(d.symbol)}
                    cursor="pointer"
                    isAnimationActive={false}
                  >
                    {Object.values(marketData)
                      .filter((d) => selectedCompanies.includes(d.symbol))
                      .map((entry) => (
                        <Cell
                          key={entry.symbol}
                          fill={entry.price >= entry.open ? "#22c55e" : "#ef4444"}
                        />
                      ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Detailed Area Chart for Selected Symbol */}
          {selectedSymbol && historyData.length > 0 ? (
            <div className="bg-[#1e293b] rounded-2xl p-6 border border-gray-800 shadow-xl flex-1 flex flex-col relative">
              {/* Header */}
              <div className="flex items-center gap-3 mb-6">
                {LOGO_MAP[selectedSymbol] && (
                  <img src={LOGO_MAP[selectedSymbol]} alt={selectedSymbol} className="w-8 h-8 rounded bg-white p-1" />
                )}
                <h2 className="text-3xl font-light text-white tracking-tight">
                  {getCompanyName(selectedSymbol)} <span className="text-gray-400 font-normal">({selectedSymbol})</span>
                </h2>
              </div>

              {/* Timeframe Controls */}
              <div className="flex items-center gap-2 mb-6 bg-[#0f172a] p-1 rounded-lg w-fit border border-gray-800">
                {["1D", "1W", "1M", "3M", "6M", "1Y"].map(tf => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${timeframe === tf
                      ? 'bg-[#22c55e] text-black shadow-md'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                      }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-5 gap-4 mb-8 bg-[#0f172a] p-4 rounded-xl border border-gray-800 text-center divide-x divide-gray-700">
                <div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Current</div>
                  <div className="text-lg font-bold text-white">${marketData[selectedSymbol]?.price.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Change</div>
                  <div className={`text-lg font-bold ${marketData[selectedSymbol]?.change >= 0 ? 'text-[#22c55e]' : 'text-red-500'}`}>
                    {marketData[selectedSymbol]?.change > 0 ? '+' : ''}{marketData[selectedSymbol]?.change.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">High</div>
                  <div className="text-lg font-bold text-white">${Math.max(...historyData.map(d => d.close)).toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Low</div>
                  <div className="text-lg font-bold text-white">${Math.min(...historyData.map(d => d.close)).toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Vol / Avg</div>
                  <div className="text-lg font-bold text-white">{((marketData[selectedSymbol]?.volume || 0) / 1000000).toFixed(1)}M</div>
                </div>
              </div>

              {/* Area Chart */}
              <div className="flex-1 min-h-[250px] -ml-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData.map((h) => ({ date: h.date, price: h.close }))}>
                    <defs>
                      <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      stroke="#475569"
                      fontSize={11}
                      tickFormatter={(val) => timeframe === '1D' ? val : val.substring(5)}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis stroke="#475569" fontSize={11} domain={['dataMin', 'dataMax']} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff' }}
                      itemStyle={{ color: '#22c55e' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#22c55e"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                      fill="url(#colorPrice)"
                      activeDot={{ r: 6, fill: '#22c55e', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Bottom Prediction Button */}
              <div className="mt-8">
                <button
                  onClick={() => setShowPredictPage(true)}
                  className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium rounded-lg shadow-lg shadow-purple-900/40 transition-all transform hover:scale-105 active:scale-95"
                >
                  View AI Prediction
                </button>
              </div>

            </div>
          ) : (
            <div className="bg-[#1e293b] rounded-2xl p-6 border border-gray-800 shadow-xl flex-1 flex items-center justify-center text-gray-500">
              Select a company to view detailed history and AI predictions.
            </div>
          )}
        </main>

        {/* --- RIGHT SIDEBAR (Leader & Loser Boards) --- */}
        <aside className="col-span-1 lg:col-span-3 flex flex-col gap-6">

          {/* Leaderboard */}
          <div className="bg-[#1e293b] rounded-2xl p-5 border border-gray-800 shadow-xl">
            <h3 className="text-xl font-bold flex items-center gap-2 mb-4 text-[#22c55e]">
              <span>🏆</span> Leaderboard
            </h3>
            <div className="space-y-4">
              {leaderboard.map(c => (
                <div key={c.symbol} onClick={() => selectSymbol(c.symbol)} className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors truncate max-w-[120px]" title={getCompanyName(c.symbol)}>
                      {getCompanyName(c.symbol)} ({c.symbol})
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-[#22c55e] text-sm font-bold">
                      +{((c.change / c.open) * 100).toFixed(2)}% <span className="text-gray-500 font-normal">({c.price.toFixed(2)})</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Loserboard */}
          <div className="bg-[#1e293b] rounded-2xl p-5 border border-gray-800 shadow-xl">
            <h3 className="text-xl font-bold flex items-center gap-2 mb-4 text-red-400">
              <span>📉</span> Loserboard
            </h3>
            <div className="space-y-4">
              {loserboard.map(c => (
                <div key={c.symbol} onClick={() => selectSymbol(c.symbol)} className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors truncate max-w-[120px]" title={getCompanyName(c.symbol)}>
                      {getCompanyName(c.symbol)} ({c.symbol})
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-red-400 text-sm font-bold">
                      {((c.change / c.open) * 100).toFixed(2)}% <span className="text-gray-500 font-normal">({c.price.toFixed(2)})</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </aside>

      </div>
    </div>
  );
}
