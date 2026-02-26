// ============================================================
// FINSAGE AI — utils.js
// Utility functions: auth, scoring, storage, stock data
// ============================================================

// --- Password & Auth ---
export const hashPassword = async (password) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

export const generateToken = (email) => btoa(`${email}:${Date.now()}`);

export const validatePassword = (password) => ({
  length: password.length >= 8,
  upper: /[A-Z]/.test(password),
  lower: /[a-z]/.test(password),
  number: /[0-9]/.test(password),
  special: /[!@#$%^&*]/.test(password),
});

// --- Financial Health Score ---
export const calculateHealthScore = (data) => {
  if (!data) return 0;
  const { income, expenses, savings, investments, debts, emergency } = data;
  if (!income || income === 0) return 0;

  let score = 0;

  // Savings ratio (30 pts)
  const savingsRatio = savings / income;
  score += Math.min(30, savingsRatio * 150);

  // Debt-to-income ratio (30 pts)
  const debtRatio = debts / income;
  if (debtRatio < 0.1) score += 30;
  else if (debtRatio < 0.2) score += 22;
  else if (debtRatio < 0.35) score += 14;
  else if (debtRatio < 0.5) score += 7;

  // Emergency fund coverage (25 pts)
  const monthlyExpenses = expenses || 1;
  const months = emergency / monthlyExpenses;
  if (months >= 6) score += 25;
  else if (months >= 3) score += 17;
  else if (months >= 1) score += 8;

  // Investment allocation (15 pts)
  const investRatio = investments / income;
  score += Math.min(15, investRatio * 75);

  return Math.min(100, Math.round(score));
};

export const getScoreGrade = (score) => {
  if (score >= 80) return { grade: "Excellent", color: "#00f5a0", emoji: "🌟" };
  if (score >= 65) return { grade: "Good", color: "#00c9ff", emoji: "✅" };
  if (score >= 45) return { grade: "Fair", color: "#f7971e", emoji: "⚠️" };
  return { grade: "At Risk", color: "#fc466b", emoji: "🔴" };
};

// --- Simulated Live Stock Data ---
export const generateStockData = () => [
  { symbol: "NIFTY 50",  price: (22450 + Math.random() * 200 - 100).toFixed(2), change: (Math.random() * 2 - 1).toFixed(2),     volume: "1.2B" },
  { symbol: "SENSEX",    price: (73800 + Math.random() * 400 - 200).toFixed(2), change: (Math.random() * 2 - 1).toFixed(2),     volume: "890M" },
  { symbol: "NASDAQ",    price: (18200 + Math.random() * 300 - 150).toFixed(2), change: (Math.random() * 3 - 1.5).toFixed(2),   volume: "2.4B" },
  { symbol: "S&P 500",   price: (5100  + Math.random() * 100 - 50).toFixed(2),  change: (Math.random() * 2 - 1).toFixed(2),     volume: "3.1B" },
  { symbol: "RELIANCE",  price: (2950  + Math.random() * 80 - 40).toFixed(2),   change: (Math.random() * 3 - 1).toFixed(2),     volume: "12M"  },
  { symbol: "TCS",       price: (4100  + Math.random() * 120 - 60).toFixed(2),  change: (Math.random() * 2.5 - 1).toFixed(2),   volume: "8M"   },
  { symbol: "INFOSYS",   price: (1780  + Math.random() * 60 - 30).toFixed(2),   change: (Math.random() * 2 - 0.8).toFixed(2),   volume: "15M"  },
  { symbol: "HDFC BANK", price: (1640  + Math.random() * 50 - 25).toFixed(2),   change: (Math.random() * 1.8 - 0.7).toFixed(2), volume: "20M"  },
];

// --- LocalStorage "Database" (simulates MongoDB) ---
export const DB = {
  getUsers:    () => JSON.parse(localStorage.getItem("fs_users")    || "{}"),
  saveUsers:   (u) => localStorage.setItem("fs_users",    JSON.stringify(u)),
  getProfiles: () => JSON.parse(localStorage.getItem("fs_profiles") || "{}"),
  saveProfiles:(p) => localStorage.setItem("fs_profiles", JSON.stringify(p)),
  getChats:    () => JSON.parse(localStorage.getItem("fs_chats")    || "{}"),
  saveChats:   (c) => localStorage.setItem("fs_chats",    JSON.stringify(c)),
};
