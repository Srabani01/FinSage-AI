// ============================================================
// FINSAGE AI — App.jsx
// Main React component: Auth + Dashboard with 4 tabs
// Requires: utils.js, styles.css
// ============================================================

import { useState, useEffect, useRef } from "react";
import "./styles.css";
import {
  hashPassword, generateToken, validatePassword,
  calculateHealthScore, getScoreGrade,
  generateStockData, DB,
} from "./utils.js";

// ============================================================
// SUB-COMPONENTS
// ============================================================

/** Animated SVG ring showing score 0–100 */
function ScoreRing({ score }) {
  const { grade, color, emoji } = getScoreGrade(score);
  const r = 68, cx = 80, cy = 80;
  const circumference = 2 * Math.PI * r;
  const dash = (score / 100) * circumference;

  return (
    <div className="score-display">
      <div className="score-ring">
        <svg width="160" height="160" viewBox="0 0 160 160">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
          <circle
            cx={cx} cy={cy} r={r} fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={`${dash} ${circumference}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 1s ease, stroke 0.5s" }}
          />
        </svg>
        <div className="score-value">
          <div className="score-number" style={{ color }}>{score}</div>
          <div className="score-label">/100</div>
        </div>
      </div>
      <div className="score-grade" style={{ color }}>{emoji} {grade}</div>
    </div>
  );
}

/** Horizontal scrolling live stock ticker */
function TickerBar({ stocks }) {
  const doubled = [...stocks, ...stocks]; // duplicate for seamless loop
  return (
    <div className="ticker-bar">
      <div className="ticker-track">
        {doubled.map((s, i) => {
          const up = parseFloat(s.change) >= 0;
          return (
            <div className="ticker-item" key={i}>
              <span className="ticker-sym">{s.symbol}</span>
              <span className="ticker-price">₹{Number(s.price).toLocaleString()}</span>
              <span className={`ticker-chg ${up ? "up" : "down"}`}>
                {up ? "▲" : "▼"}{Math.abs(s.change)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// AUTH SCREENS
// ============================================================

function LoginScreen({ onLogin, onSwitch }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const handle = async () => {
    setError("");
    const { email, password } = form;
    if (!email || !password) { setError("All fields are required."); return; }

    const users = DB.getUsers();
    if (!users[email]) { setError("No account found with this email."); return; }

    const hashed = await hashPassword(password);
    if (users[email].password !== hashed) { setError("Incorrect password."); return; }

    onLogin({ name: users[email].name, email, token: generateToken(email) });
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="logo">
          <div className="logo-icon">💎</div>
          <div className="logo-text">Fin<span>Sage</span> AI</div>
        </div>
        <div className="auth-title">Welcome back</div>
        <div className="auth-sub">→ Sign in to your financial dashboard</div>
        {error && <div className="error-msg">{error}</div>}

        <div className="input-group">
          <label className="input-label">Email</label>
          <input className="input-field" type="email" placeholder="you@example.com"
            value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
        </div>
        <div className="input-group">
          <label className="input-label">Password</label>
          <input className="input-field" type="password" placeholder="••••••••"
            value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
            onKeyDown={e => e.key === "Enter" && handle()} />
        </div>

        <button className="btn-primary" onClick={handle}>Sign In →</button>
        <div className="auth-switch">
          No account? <button onClick={onSwitch}>Create one</button>
        </div>
      </div>
    </div>
  );
}

function SignupScreen({ onSignup, onSwitch }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const pwChecks = validatePassword(form.password);

  const handle = async () => {
    setError("");
    const { name, email, password } = form;
    if (!name || !email || !password) { setError("All fields are required."); return; }
    if (!Object.values(pwChecks).every(Boolean)) { setError("Password does not meet requirements."); return; }

    const users = DB.getUsers();
    if (users[email]) { setError("Email already registered."); return; }

    const hashed = await hashPassword(password);
    users[email] = { name, email, password: hashed, createdAt: new Date().toISOString() };
    DB.saveUsers(users);

    onSignup({ name, email, token: generateToken(email) });
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="logo">
          <div className="logo-icon">💎</div>
          <div className="logo-text">Fin<span>Sage</span> AI</div>
        </div>
        <div className="auth-title">Create account</div>
        <div className="auth-sub">→ Start your financial intelligence journey</div>
        {error && <div className="error-msg">{error}</div>}

        <div className="input-group">
          <label className="input-label">Full Name</label>
          <input className="input-field" placeholder="Rahul Sharma"
            value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
        </div>
        <div className="input-group">
          <label className="input-label">Email</label>
          <input className="input-field" type="email" placeholder="you@example.com"
            value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
        </div>
        <div className="input-group">
          <label className="input-label">Password</label>
          <input className="input-field" type="password" placeholder="Min 8 chars"
            value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          <div className="password-checks">
            {[["length","8+ chars"],["upper","A-Z"],["lower","a-z"],["number","0-9"],["special","!@#"]].map(([k, l]) => (
              <span key={k} className={`check-pill ${pwChecks[k] ? "pass" : "fail"}`}>
                {pwChecks[k] ? "✓" : "·"} {l}
              </span>
            ))}
          </div>
        </div>

        <button className="btn-primary" onClick={handle}>Create Account →</button>
        <div className="auth-switch">
          Have an account? <button onClick={onSwitch}>Sign in</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// DASHBOARD TABS
// ============================================================

function OverviewTab({ financialData, score, stocks }) {
  const fd = {
    income:      parseFloat(financialData.income)      || 0,
    expenses:    parseFloat(financialData.expenses)    || 0,
    savings:     parseFloat(financialData.savings)     || 0,
    investments: parseFloat(financialData.investments) || 0,
    debts:       parseFloat(financialData.debts)       || 0,
    emergency:   parseFloat(financialData.emergency)   || 0,
  };

  const monthsCoverage = fd.expenses > 0 ? (fd.emergency / fd.expenses).toFixed(1) : "—";
  const debtRatio      = fd.income > 0   ? ((fd.debts / fd.income) * 100).toFixed(1) : "—";
  const savingsRate    = fd.income > 0   ? ((fd.savings / fd.income) * 100).toFixed(1) : "—";
  const { grade, color } = getScoreGrade(score);

  return (
    <>
      <div className="page-header">
        <div className="page-title">Financial Overview</div>
        <div className="page-sub">→ Your complete financial health at a glance</div>
      </div>

      <TickerBar stocks={stocks} />

      {/* Stat cards */}
      <div className="grid-4">
        {[
          { label: "Monthly Income",   value: `₹${fd.income.toLocaleString()}`,      sub: "Gross income",           color: "var(--accent2)" },
          { label: "Monthly Expenses", value: `₹${fd.expenses.toLocaleString()}`,    sub: `${fd.income > 0 ? ((fd.expenses/fd.income)*100).toFixed(0) : 0}% of income`, color: "var(--accent3)" },
          { label: "Total Savings",    value: `₹${fd.savings.toLocaleString()}`,     sub: `${savingsRate}% savings rate`, color: "var(--gold)"    },
          { label: "Investments",      value: `₹${fd.investments.toLocaleString()}`, sub: "Deployed capital",       color: "var(--accent)"  },
        ].map((s, i) => (
          <div className="card stat-card" key={i}>
            <div className="card-title">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-change" style={{ color: "var(--muted)" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        {/* Score + progress bars */}
        <div className="card">
          <div className="card-title">Financial Health Score</div>
          <ScoreRing score={score} />
          <div style={{ marginTop: 20 }}>
            {[
              { label: "Savings Rate",       val: savingsRate + "%",   pct: Math.min(100, (fd.savings/fd.income)*300) || 0, color: "var(--accent2)" },
              { label: "Emergency Coverage", val: monthsCoverage + " mo", pct: Math.min(100, (parseFloat(monthsCoverage)||0)/6*100), color: "var(--accent)" },
              { label: "Debt Exposure",      val: debtRatio + "%",     pct: Math.min(100, parseFloat(debtRatio)||0), color: parseFloat(debtRatio) > 30 ? "var(--accent3)" : "var(--gold)" },
            ].map(b => (
              <div key={b.label} style={{ marginBottom: 12 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"var(--muted)", marginBottom:4 }}>
                  <span>{b.label}</span>
                  <span style={{ fontFamily:"JetBrains Mono", color:"var(--text)" }}>{b.val}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: b.pct + "%", background: b.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Metric breakdown */}
        <div className="card">
          <div className="card-title">Financial Breakdown</div>
          {[
            { label:"Monthly Income",     val:`₹${fd.income.toLocaleString()}`,      color:"var(--accent2)" },
            { label:"Monthly Expenses",   val:`₹${fd.expenses.toLocaleString()}`,    color:"var(--accent3)" },
            { label:"Net Cash Flow",      val:`₹${(fd.income-fd.expenses).toLocaleString()}`, color: fd.income-fd.expenses>=0?"var(--accent2)":"var(--accent3)" },
            { label:"Total Savings",      val:`₹${fd.savings.toLocaleString()}`,     color:null },
            { label:"Investments",        val:`₹${fd.investments.toLocaleString()}`, color:"var(--accent)" },
            { label:"Total Debts",        val:`₹${fd.debts.toLocaleString()}`,       color:"var(--accent3)" },
            { label:"Emergency Fund",     val:`₹${fd.emergency.toLocaleString()}`,   color:"var(--gold)" },
            { label:"Emergency Coverage", val:`${monthsCoverage} months`,            color:null },
            { label:"Debt-to-Income",     val:`${debtRatio}%`,                       color: parseFloat(debtRatio)>35?"var(--accent3)":null },
          ].map(m => (
            <div className="metric-row" key={m.label}>
              <span className="metric-label">{m.label}</span>
              <span className="metric-value" style={m.color ? {color:m.color} : {}}>{m.val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* AI Insights */}
      <div className="card">
        <div className="card-title">AI Insights</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
          {score < 40 && (
            <div className="insight-card" style={{borderColor:"var(--accent3)"}}>
              <h4 style={{color:"var(--accent3)"}}>⚠️ High Risk</h4>
              <p>Your financial health needs immediate attention. Focus on reducing debts and building an emergency fund.</p>
            </div>
          )}
          {parseFloat(debtRatio) > 35 && (
            <div className="insight-card" style={{borderColor:"var(--accent3)"}}>
              <h4 style={{color:"var(--accent3)"}}>💳 Debt Alert</h4>
              <p>Debt-to-income ratio is {debtRatio}%. Target below 30% for financial stability.</p>
            </div>
          )}
          {parseFloat(monthsCoverage) < 3 && fd.expenses > 0 && (
            <div className="insight-card" style={{borderColor:"var(--gold)"}}>
              <h4 style={{color:"var(--gold)"}}>🛡️ Emergency Fund</h4>
              <p>Only {monthsCoverage} months coverage. Build to 6 months for full security.</p>
            </div>
          )}
          {parseFloat(savingsRate) < 20 && fd.income > 0 && (
            <div className="insight-card" style={{borderColor:"var(--gold)"}}>
              <h4 style={{color:"var(--gold)"}}>💰 Save More</h4>
              <p>Savings rate is {savingsRate}%. Aim for 20%+ to build long-term wealth.</p>
            </div>
          )}
          {score >= 65 && (
            <div className="insight-card" style={{borderColor:"var(--accent2)"}}>
              <h4 style={{color:"var(--accent2)"}}>✅ {grade}</h4>
              <p>Your financial health score is {score}/100. Keep up the excellent work!</p>
            </div>
          )}
          {fd.investments === 0 && fd.income > 0 && (
            <div className="insight-card" style={{borderColor:"var(--accent)"}}>
              <h4 style={{color:"var(--accent)"}}>📈 Start Investing</h4>
              <p>No investments recorded. Consider SIP, mutual funds, or FD to grow wealth.</p>
            </div>
          )}
          {!fd.income && (
            <div className="insight-card">
              <h4>👋 Get Started</h4>
              <p>Enter your financial data in the Profile tab to unlock personalized AI insights.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function ProfileTab({ financialData, setFinancialData, score, onSave, saving }) {
  const fd = {
    income:      parseFloat(financialData.income)      || 0,
    expenses:    parseFloat(financialData.expenses)    || 0,
    savings:     parseFloat(financialData.savings)     || 0,
    investments: parseFloat(financialData.investments) || 0,
    debts:       parseFloat(financialData.debts)       || 0,
    emergency:   parseFloat(financialData.emergency)   || 0,
  };
  const monthsCoverage = fd.expenses > 0 ? (fd.emergency / fd.expenses).toFixed(1) : "—";
  const debtRatio      = fd.income > 0 ? ((fd.debts / fd.income) * 100).toFixed(1) : "—";
  const savingsRate    = fd.income > 0 ? ((fd.savings / fd.income) * 100).toFixed(1) : "—";

  return (
    <>
      <div className="page-header">
        <div className="page-title">Financial Profile</div>
        <div className="page-sub">→ Your data is encrypted and stored securely</div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>Monthly Financials</div>
          <div className="form-grid">
            {[
              { key:"income",      label:"Monthly Income"   },
              { key:"expenses",    label:"Monthly Expenses" },
              { key:"savings",     label:"Total Savings"    },
              { key:"investments", label:"Investments"      },
              { key:"debts",       label:"Total Debts"      },
              { key:"emergency",   label:"Emergency Fund"   },
            ].map(f => (
              <div key={f.key} className="input-group">
                <label className="input-label">{f.label}</label>
                <div className="input-wrapper">
                  <span className="input-prefix">₹</span>
                  <input
                    className="input-field with-prefix"
                    type="number" placeholder="0"
                    value={financialData[f.key]}
                    onChange={e => setFinancialData(p => ({ ...p, [f.key]: e.target.value }))}
                  />
                </div>
              </div>
            ))}
          </div>
          <button className="btn-save" onClick={onSave} disabled={saving}>
            {saving ? "Saving..." : "💾 Save Profile"}
          </button>
        </div>

        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-title">Live Score Preview</div>
            <ScoreRing score={score} />
          </div>
          <div className="card">
            <div className="card-title">Score Factors</div>
            {[
              { label:"Savings Ratio",  target:"≥20%",  current: savingsRate + "%",    ok: parseFloat(savingsRate) >= 20 },
              { label:"Debt Ratio",     target:"<30%",  current: debtRatio + "%",      ok: parseFloat(debtRatio) < 30 },
              { label:"Emergency Fund", target:"≥6mo",  current: monthsCoverage + "mo", ok: parseFloat(monthsCoverage) >= 6 },
              { label:"Investment Rate",target:"≥10%",  current: fd.income > 0 ? ((fd.investments/fd.income)*100).toFixed(1)+"%" : "—", ok: fd.income > 0 && (fd.investments/fd.income) >= 0.1 },
            ].map(f => (
              <div className="metric-row" key={f.label}>
                <div>
                  <div className="metric-label">{f.label}</div>
                  <div style={{ fontSize:11, color:"var(--muted)", fontFamily:"JetBrains Mono" }}>Target: {f.target}</div>
                </div>
                <span style={{ color: f.ok?"var(--accent2)":"var(--accent3)", fontFamily:"JetBrains Mono", fontSize:14, fontWeight:600 }}>
                  {f.ok ? "✓ " : "✗ "}{f.current}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function MarketsTab({ stocks }) {
  return (
    <>
      <div className="page-header">
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:4 }}>
          <div className="page-title">Market Intelligence</div>
          <span className="badge live"><span className="pulse">●</span> LIVE</span>
        </div>
        <div className="page-sub">→ Auto-refreshes every 5 seconds with simulated market data</div>
      </div>

      <TickerBar stocks={stocks} />

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {stocks.slice(0, 4).map((s, i) => {
          const up = parseFloat(s.change) >= 0;
          return (
            <div className="card" key={i}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div>
                  <div className="card-title">{s.symbol}</div>
                  <div style={{ fontSize:28, fontWeight:800, fontFamily:"JetBrains Mono", color: up?"var(--accent2)":"var(--accent3)" }}>
                    ₹{Number(s.price).toLocaleString()}
                  </div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:20, marginBottom:4 }}>{up ? "📈" : "📉"}</div>
                  <span className={`ticker-chg ${up?"up":"down"}`} style={{ fontSize:14, padding:"5px 10px" }}>
                    {up ? "▲" : "▼"} {Math.abs(s.change)}%
                  </span>
                </div>
              </div>
              <div style={{ marginTop:12, fontSize:12, color:"var(--muted)", fontFamily:"JetBrains Mono" }}>
                Vol: {s.volume}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-title">All Market Data</div>
        <table className="stock-table">
          <thead>
            <tr><th>Symbol</th><th>Price</th><th>Change %</th><th>Volume</th><th>Signal</th></tr>
          </thead>
          <tbody>
            {stocks.map((s, i) => {
              const up = parseFloat(s.change) >= 0;
              return (
                <tr key={i}>
                  <td style={{ fontWeight:700, color:"var(--text)" }}>{s.symbol}</td>
                  <td>₹{Number(s.price).toLocaleString()}</td>
                  <td className={up?"positive":"negative"}>{up?"▲":"▼"} {Math.abs(s.change)}%</td>
                  <td style={{ color:"var(--muted)" }}>{s.volume}</td>
                  <td>
                    <span className="badge" style={ up
                      ? {background:"rgba(0,245,160,0.12)",color:"var(--accent2)",border:"1px solid rgba(0,245,160,0.3)"}
                      : {background:"rgba(252,70,107,0.12)",color:"var(--accent3)",border:"1px solid rgba(252,70,107,0.3)"}
                    }>{up ? "BUY" : "WATCH"}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ChatTab({ messages, onSend, loading, input, setInput }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const quickPrompts = [
    "How is my financial health?",
    "Am I at financial risk?",
    "How to improve my score?",
    "Investment suggestions?",
  ];

  return (
    <>
      <div className="page-header">
        <div className="page-title">AI Financial Advisor</div>
        <div className="page-sub">→ Powered by Claude · Context-aware · Knows your financial profile</div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="chat-container">
          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role === "user" ? "user" : "ai"}`}>
                {m.role === "ai" && (
                  <div style={{ fontSize:11, color:"var(--muted)", marginBottom:4, fontFamily:"JetBrains Mono", display:"flex", alignItems:"center", gap:6 }}>
                    <span style={{ fontSize:16 }}>💎</span> FinSage AI
                  </div>
                )}
                <div className="msg-bubble">{m.content}</div>
                <div className="msg-time">{m.time}</div>
              </div>
            ))}

            {loading && (
              <div className="msg ai">
                <div style={{ fontSize:11, color:"var(--muted)", marginBottom:4, fontFamily:"JetBrains Mono" }}>💎 FinSage AI</div>
                <div className="msg-bubble">
                  <div className="typing-indicator">
                    <div className="dot" /><div className="dot" /><div className="dot" />
                  </div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div style={{ padding:"8px 16px", borderTop:"1px solid var(--border)", display:"flex", gap:8, flexWrap:"wrap" }}>
            {quickPrompts.map(q => (
              <button key={q} onClick={() => setInput(q)}
                style={{ fontSize:11, padding:"5px 10px", background:"rgba(0,180,255,0.08)", border:"1px solid var(--border)", borderRadius:20, color:"var(--accent)", cursor:"pointer", fontFamily:"JetBrains Mono" }}>
                {q}
              </button>
            ))}
          </div>

          <div className="chat-input-area">
            <textarea
              className="chat-input" rows={2}
              placeholder="Ask about your financial health, risk, investments..."
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
            />
            <button className="btn-send" onClick={onSend} disabled={loading || !input.trim()}>
              {loading ? "..." : "Send →"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ============================================================
// ROOT APP COMPONENT
// ============================================================
export default function App() {
  const [screen, setScreen]           = useState("login");      // "login" | "signup" | "dashboard"
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab]     = useState("overview");
  const [toast, setToast]             = useState("");
  const [saving, setSaving]           = useState(false);
  const [stocks, setStocks]           = useState(generateStockData());
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput]     = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const [financialData, setFinancialData] = useState({
    income: "", expenses: "", savings: "",
    investments: "", debts: "", emergency: "",
  });

  // Recalculate score whenever financial data changes
  const score = calculateHealthScore({
    income:      parseFloat(financialData.income)      || 0,
    expenses:    parseFloat(financialData.expenses)    || 0,
    savings:     parseFloat(financialData.savings)     || 0,
    investments: parseFloat(financialData.investments) || 0,
    debts:       parseFloat(financialData.debts)       || 0,
    emergency:   parseFloat(financialData.emergency)   || 0,
  });

  // Refresh stock data every 5s
  useEffect(() => {
    const t = setInterval(() => setStocks(generateStockData()), 5000);
    return () => clearInterval(t);
  }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  // ---- AUTH ----
  const handleLogin = (user) => {
    setCurrentUser(user);

    const profiles = DB.getProfiles();
    if (profiles[user.email]) setFinancialData(profiles[user.email]);

    const chats = DB.getChats();
    if (chats[user.email]) {
      setChatMessages(chats[user.email]);
    } else {
      const init = [{ role:"ai", content:`Welcome back, ${user.name}! 👋\n\nYour financial data has been loaded. I'm ready to help you with personalized financial insights.`, time: new Date().toLocaleTimeString() }];
      chats[user.email] = init;
      DB.saveChats(chats);
      setChatMessages(init);
    }
    setScreen("dashboard");
  };

  const handleSignup = (user) => {
    setCurrentUser(user);
    const chats = DB.getChats();
    const init  = [{ role:"ai", content:`Welcome to FinSage AI, ${user.name}! 👋\n\nI'm your personal financial intelligence assistant. Start by entering your financial data in the Profile tab, and I'll give you personalized insights.\n\nYou can ask me things like:\n• "How is my financial health?"\n• "Am I saving enough?"\n• "Am I at financial risk?"`, time: new Date().toLocaleTimeString() }];
    chats[user.email] = init;
    DB.saveChats(chats);
    setChatMessages(init);
    setScreen("dashboard");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setFinancialData({ income:"", expenses:"", savings:"", investments:"", debts:"", emergency:"" });
    setChatMessages([]);
    setActiveTab("overview");
    setScreen("login");
  };

  // ---- FINANCIAL SAVE ----
  const handleSaveFinancial = () => {
    setSaving(true);
    const profiles = DB.getProfiles();
    profiles[currentUser.email] = financialData;
    DB.saveProfiles(profiles);
    setTimeout(() => { setSaving(false); showToast("✅ Financial profile saved successfully!"); }, 600);
  };

  // ---- CHATBOT ----
  const buildSystemPrompt = () => {
    const fd = {
      income:      parseFloat(financialData.income)      || 0,
      expenses:    parseFloat(financialData.expenses)    || 0,
      savings:     parseFloat(financialData.savings)     || 0,
      investments: parseFloat(financialData.investments) || 0,
      debts:       parseFloat(financialData.debts)       || 0,
      emergency:   parseFloat(financialData.emergency)   || 0,
    };
    const monthsCoverage = fd.expenses > 0 ? (fd.emergency / fd.expenses).toFixed(1) : "N/A";
    const debtRatio      = fd.income   > 0 ? ((fd.debts / fd.income) * 100).toFixed(1) : "N/A";
    const savingsRatio   = fd.income   > 0 ? ((fd.savings / fd.income) * 100).toFixed(1) : "N/A";

    return `You are FinSage AI, an expert financial intelligence assistant. You have access to the user's complete financial profile:

USER: ${currentUser?.name}
FINANCIAL HEALTH SCORE: ${score}/100
GRADE: ${getScoreGrade(score).grade}

FINANCIAL DATA:
- Monthly Income:   ₹${fd.income.toLocaleString()}
- Monthly Expenses: ₹${fd.expenses.toLocaleString()}
- Savings:          ₹${fd.savings.toLocaleString()} (${savingsRatio}% of income)
- Investments:      ₹${fd.investments.toLocaleString()}
- Debts:            ₹${fd.debts.toLocaleString()} (${debtRatio}% of income)
- Emergency Fund:   ₹${fd.emergency.toLocaleString()} (${monthsCoverage} months coverage)

MARKET: NIFTY ~22,400 | SENSEX ~73,800 | NASDAQ ~18,200 | S&P 500 ~5,100

INSTRUCTIONS:
- Be concise but insightful. Use bullet points for clarity.
- Always reference the user's actual numbers when relevant.
- Provide specific, actionable advice.
- Flag risks clearly but constructively.
- If financial data is missing, encourage them to fill their profile.
- Use Indian financial context (₹, SIP, FD, PPF, EPF, etc.) when relevant.
- Keep responses under 200 words unless detailed analysis is requested.`;
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = { role:"user", content: chatInput.trim(), time: new Date().toLocaleTimeString() };
    const newMessages = [...chatMessages, userMsg];
    setChatMessages(newMessages);
    setChatInput("");
    setChatLoading(true);

    try {
      const apiMessages = newMessages.map(m => ({
        role: m.role === "ai" ? "assistant" : "user",
        content: m.content,
      }));

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildSystemPrompt(),
          messages: apiMessages,
        }),
      });

      const data = await response.json();
      const aiText = data.content?.[0]?.text || "I'm having trouble connecting. Please try again.";
      const aiMsg  = { role:"ai", content: aiText, time: new Date().toLocaleTimeString() };
      const final  = [...newMessages, aiMsg];
      setChatMessages(final);

      const chats = DB.getChats();
      chats[currentUser.email] = final;
      DB.saveChats(chats);
    } catch {
      setChatMessages(prev => [...prev, { role:"ai", content:"⚠️ Connection error. Please check your network and try again.", time: new Date().toLocaleTimeString() }]);
    }
    setChatLoading(false);
  };

  // ============================================================
  // RENDER
  // ============================================================

  if (screen === "login")  return <div className="app"><div className="orb1" /><div className="orb2" /><LoginScreen  onLogin={handleLogin}   onSwitch={() => setScreen("signup")} /></div>;
  if (screen === "signup") return <div className="app"><div className="orb1" /><div className="orb2" /><SignupScreen onSignup={handleSignup} onSwitch={() => setScreen("login")} /></div>;

  const navItems = [
    { id:"overview", icon:"📊", label:"Overview" },
    { id:"profile",  icon:"💾", label:"Profile"  },
    { id:"stocks",   icon:"📈", label:"Markets"  },
    { id:"chat",     icon:"🤖", label:"AI Chat"  },
  ];

  return (
    <div className="app">
      <div className="orb1" /><div className="orb2" />
      {toast && <div className="success-toast">{toast}</div>}

      <div className="dashboard">
        {/* ---- SIDEBAR ---- */}
        <aside className="sidebar">
          <div className="sidebar-logo">
            <div className="logo">
              <div className="logo-icon" style={{ width:36, height:36, fontSize:16 }}>💎</div>
              <div className="logo-text" style={{ fontSize:18 }}>Fin<span>Sage</span> AI</div>
            </div>
          </div>

          {navItems.map(n => (
            <div key={n.id} className={`nav-item ${activeTab === n.id ? "active" : ""}`} onClick={() => setActiveTab(n.id)}>
              <span className="nav-icon">{n.icon}</span>
              <span className="nav-label">{n.label}</span>
            </div>
          ))}

          <div className="sidebar-bottom">
            <div className="user-chip">
              <div className="user-avatar">{currentUser?.name?.[0]?.toUpperCase()}</div>
              <div className="user-info">
                <div className="user-name">{currentUser?.name}</div>
                <div className="user-email">{currentUser?.email}</div>
              </div>
            </div>
            <button className="btn-logout" onClick={handleLogout}>Sign Out</button>
          </div>
        </aside>

        {/* ---- MAIN CONTENT ---- */}
        <main className="main-content">
          {activeTab === "overview" && <OverviewTab financialData={financialData} score={score} stocks={stocks} />}
          {activeTab === "profile"  && <ProfileTab  financialData={financialData} setFinancialData={setFinancialData} score={score} onSave={handleSaveFinancial} saving={saving} />}
          {activeTab === "stocks"   && <MarketsTab  stocks={stocks} />}
          {activeTab === "chat"     && <ChatTab messages={chatMessages} onSend={sendMessage} loading={chatLoading} input={chatInput} setInput={setChatInput} />}
        </main>
      </div>
    </div>
  );
}
