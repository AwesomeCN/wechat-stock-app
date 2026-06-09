const STORAGE_KEY = "daily-stock-monitor-state"

const MARKET_INDEXES = [
  { code: "000001.SH", name: "上证指数", price: 3246.82, change: 0.48, amplitude: 0.92 },
  { code: "399001.SZ", name: "深证成指", price: 10318.44, change: -0.18, amplitude: 1.08 },
  { code: "399006.SZ", name: "创业板指", price: 2038.27, change: 0.72, amplitude: 1.36 }
]

const STOCK_CATALOG = [
  { code: "600519", name: "贵州茅台", market: "SH", industry: "消费", price: 1518.2, change: 1.12, high: 1532.8, low: 1498.5, volume: "2.8万手", turnover: "42.6亿" },
  { code: "000858", name: "五粮液", market: "SZ", industry: "消费", price: 135.46, change: -0.84, high: 137.2, low: 133.9, volume: "18.4万手", turnover: "24.9亿" },
  { code: "300750", name: "宁德时代", market: "SZ", industry: "新能源", price: 202.74, change: 2.06, high: 205.9, low: 198.1, volume: "31.2万手", turnover: "62.7亿" },
  { code: "002594", name: "比亚迪", market: "SZ", industry: "汽车", price: 246.38, change: 0.66, high: 249.4, low: 241.8, volume: "21.6万手", turnover: "53.1亿" },
  { code: "601318", name: "中国平安", market: "SH", industry: "金融", price: 43.82, change: -1.24, high: 44.68, low: 43.52, volume: "88.7万手", turnover: "38.9亿" },
  { code: "600036", name: "招商银行", market: "SH", industry: "金融", price: 34.15, change: 0.32, high: 34.43, low: 33.71, volume: "73.5万手", turnover: "25.1亿" },
  { code: "688981", name: "中芯国际", market: "SH", industry: "半导体", price: 49.68, change: 3.18, high: 50.42, low: 48.26, volume: "47.9万手", turnover: "23.7亿" },
  { code: "002415", name: "海康威视", market: "SZ", industry: "科技", price: 31.22, change: -0.52, high: 31.8, low: 30.95, volume: "40.6万手", turnover: "12.7亿" }
]

const DEFAULT_WATCHLIST = [
  { code: "600519", upper: 1550, lower: 1480 },
  { code: "300750", upper: 208, lower: 195 },
  { code: "688981", upper: 51, lower: 47 }
]

function todayText() {
  const now = new Date()
  const month = `${now.getMonth() + 1}`.padStart(2, "0")
  const day = `${now.getDate()}`.padStart(2, "0")
  const hour = `${now.getHours()}`.padStart(2, "0")
  const minute = `${now.getMinutes()}`.padStart(2, "0")
  return `${month}-${day} ${hour}:${minute}`
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function findStock(code) {
  return STOCK_CATALOG.find((item) => item.code === code)
}

function normalizeState(state) {
  if (!state || !Array.isArray(state.watchlist)) {
    return {
      watchlist: clone(DEFAULT_WATCHLIST),
      lastUpdated: todayText()
    }
  }

  return {
    watchlist: state.watchlist
      .filter((item) => findStock(item.code))
      .map((item) => ({
        code: item.code,
        upper: Number(item.upper) || 0,
        lower: Number(item.lower) || 0
      })),
    lastUpdated: state.lastUpdated || todayText()
  }
}

function readState() {
  try {
    return normalizeState(wx.getStorageSync(STORAGE_KEY))
  } catch (error) {
    return normalizeState()
  }
}

function saveState(state) {
  wx.setStorageSync(STORAGE_KEY, normalizeState(state))
}

function withQuoteShape(stock, alertConfig, seed = 0) {
  const swing = Math.sin((Date.now() / 100000) + seed) * 0.34
  const change = Number((stock.change + swing).toFixed(2))
  const price = Number((stock.price * (1 + swing / 100)).toFixed(2))
  const previousClose = Number((price / (1 + change / 100)).toFixed(2))
  const upper = Number(alertConfig.upper) || 0
  const lower = Number(alertConfig.lower) || 0
  const alertType = upper && price >= upper ? "upper" : lower && price <= lower ? "lower" : ""
  const score = Math.max(8, Math.min(99, Math.round(62 + change * 9 + stock.price % 11)))

  return {
    ...stock,
    price,
    change,
    previousClose,
    upper,
    lower,
    alertType,
    score,
    trend: buildTrend(change, seed)
  }
}

function buildTrend(change, seed) {
  const base = 44 + Math.min(16, Math.max(-16, change * 4))
  return Array.from({ length: 10 }).map((_, index) => {
    const wave = Math.sin(index * 0.9 + seed) * 12
    return Math.max(18, Math.min(78, Math.round(base + wave + index * change)))
  })
}

function getDashboardData() {
  const state = readState()
  const stocks = state.watchlist
    .map((config, index) => {
      const stock = findStock(config.code)
      return stock ? withQuoteShape(stock, config, index) : null
    })
    .filter(Boolean)

  return {
    indexes: MARKET_INDEXES.map((item, index) => ({
      ...item,
      change: Number((item.change + Math.sin(Date.now() / 120000 + index) * 0.12).toFixed(2))
    })),
    stocks,
    state,
    updatedText: state.lastUpdated
  }
}

function refreshDashboardData() {
  const state = readState()
  state.lastUpdated = todayText()
  saveState(state)
  return getDashboardData()
}

function searchStocks(keyword) {
  const value = `${keyword || ""}`.trim().toLowerCase()
  if (!value) {
    return clone(STOCK_CATALOG)
  }

  return STOCK_CATALOG.filter((stock) => {
    return stock.code.includes(value) || stock.name.toLowerCase().includes(value) || stock.industry.toLowerCase().includes(value)
  })
}

function addStock(code) {
  const state = readState()
  if (!findStock(code) || state.watchlist.some((item) => item.code === code)) {
    return state
  }

  state.watchlist.unshift({ code, upper: 0, lower: 0 })
  saveState(state)
  return readState()
}

function removeStock(code) {
  const state = readState()
  state.watchlist = state.watchlist.filter((item) => item.code !== code)
  saveState(state)
  return readState()
}

function updateAlert(code, field, value) {
  const state = readState()
  state.watchlist = state.watchlist.map((item) => {
    if (item.code !== code) {
      return item
    }
    return {
      ...item,
      [field]: Math.max(0, Number(value) || 0)
    }
  })
  saveState(state)
  return readState()
}

module.exports = {
  addStock,
  getDashboardData,
  refreshDashboardData,
  removeStock,
  searchStocks,
  updateAlert
}
