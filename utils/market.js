const STORAGE_KEY = "daily-stock-monitor-state"

const MARKET_INDEXES = [
  { code: "000001.SH", name: "上证指数", point: 3246.82, change: 0.48, changePoint: 15.52 },
  { code: "399001.SZ", name: "深证成指", point: 10318.44, change: -0.18, changePoint: -18.62 },
  { code: "399006.SZ", name: "创业板指", point: 2038.27, change: 0.72, changePoint: 14.51 }
]

const FUTURES = [
  { code: "CU9999.SHF", secid: "113.cum", name: "沪铜主连", price: 78620, change: 0.64, changeValue: 500, unit: "元/吨" }
]

const STOCK_CATALOG = [
  { code: "600519", name: "贵州茅台", market: "SH", industry: "白酒", price: 1518.2, change: 1.12, turnover: "42.6亿" },
  { code: "000858", name: "五粮液", market: "SZ", industry: "白酒", price: 135.46, change: -0.84, turnover: "24.9亿" },
  { code: "600809", name: "山西汾酒", market: "SH", industry: "白酒", price: 205.38, change: 2.46, turnover: "15.3亿" },
  { code: "300750", name: "宁德时代", market: "SZ", industry: "新能源", price: 202.74, change: 2.06, turnover: "62.7亿" },
  { code: "002594", name: "比亚迪", market: "SZ", industry: "新能源", price: 246.38, change: 0.66, turnover: "53.1亿" },
  { code: "688599", name: "天合光能", market: "SH", industry: "新能源", price: 20.86, change: -1.38, turnover: "8.4亿" },
  { code: "601318", name: "中国平安", market: "SH", industry: "金融", price: 43.82, change: -1.24, turnover: "38.9亿" },
  { code: "600036", name: "招商银行", market: "SH", industry: "金融", price: 34.15, change: 0.32, turnover: "25.1亿" },
  { code: "601398", name: "工商银行", market: "SH", industry: "金融", price: 6.28, change: -0.48, turnover: "19.8亿" },
  { code: "688981", name: "中芯国际", market: "SH", industry: "半导体", price: 49.68, change: 3.18, turnover: "23.7亿" },
  { code: "603501", name: "韦尔股份", market: "SH", industry: "半导体", price: 98.42, change: 2.28, turnover: "17.5亿" },
  { code: "688256", name: "寒武纪", market: "SH", industry: "半导体", price: 214.8, change: -2.64, turnover: "31.2亿" },
  { code: "002415", name: "海康威视", market: "SZ", industry: "人工智能", price: 31.22, change: -0.52, turnover: "12.7亿" },
  { code: "300308", name: "中际旭创", market: "SZ", industry: "人工智能", price: 132.35, change: 4.82, turnover: "41.6亿" },
  { code: "000938", name: "紫光股份", market: "SZ", industry: "人工智能", price: 28.56, change: 3.12, turnover: "18.8亿" },
  { code: "600048", name: "保利发展", market: "SH", industry: "房地产", price: 8.96, change: -2.18, turnover: "10.6亿" },
  { code: "000002", name: "万科A", market: "SZ", industry: "房地产", price: 6.84, change: -3.72, turnover: "13.7亿" },
  { code: "001979", name: "招商蛇口", market: "SZ", industry: "房地产", price: 9.72, change: -1.88, turnover: "7.1亿" }
]

const DEFAULT_WATCHLIST = [
  { code: "600519", upper: 1550, lower: 1480 },
  { code: "300750", upper: 208, lower: 195 },
  { code: "688981", upper: 51, lower: 47 },
  { code: "300308", upper: 138, lower: 125 }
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

function inferMarketFromSecid(secid, fallback = "SH") {
  if (`${secid}`.startsWith("0.")) {
    return "SZ"
  }

  return fallback
}

function inferMarketFromCode(code) {
  return `${code}`.startsWith("6") ? "SH" : "SZ"
}

function inferSecidFromMarket(market, code) {
  return `${market === "SH" ? 1 : 0}.${code}`
}

function resolveStock(stockConfig) {
  const stock = findStock(stockConfig.code)
  if (stock) {
    return stock
  }
  const market = stockConfig.market || (stockConfig.secid ? inferMarketFromSecid(stockConfig.secid) : inferMarketFromCode(stockConfig.code))

  return {
    code: stockConfig.code,
    industry: stockConfig.industry || "自选",
    market,
    name: stockConfig.name || stockConfig.code,
    price: Number(stockConfig.price) || 0,
    secid: stockConfig.secid || inferSecidFromMarket(market, stockConfig.code),
    turnover: stockConfig.turnover || "--",
    change: Number(stockConfig.change) || 0
  }
}

function findIndex(code) {
  return MARKET_INDEXES.find((item) => item.code === code) || MARKET_INDEXES[0]
}

function findFuture(code) {
  return FUTURES.find((item) => item.code === code) || FUTURES[0]
}

function findDefaultWatch(code) {
  return DEFAULT_WATCHLIST.find((item) => item.code === code) || {}
}

function readNumber(item, field, fallback = 0) {
  if (Object.prototype.hasOwnProperty.call(item, field)) {
    return Number(item[field]) || 0
  }

  return fallback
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
      .filter((item) => item && item.code && (findStock(item.code) || item.name))
      .map((item) => {
        const defaultWatch = findDefaultWatch(item.code)
        return {
          code: item.code,
          industry: item.industry || "",
          market: item.market || "",
          name: item.name || "",
          secid: item.secid || "",
          upper: readNumber(item, "upper", defaultWatch.upper || 0),
          lower: readNumber(item, "lower", defaultWatch.lower || 0)
        }
      }),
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

function isValidNumber(value) {
  return typeof value === "number" && !Number.isNaN(value) && value !== -1
}

function formatAmount(value) {
  if (!isValidNumber(value)) {
    return "--"
  }

  if (value >= 100000000) {
    return `${(value / 100000000).toFixed(1)}亿`
  }

  if (value >= 10000) {
    return `${(value / 10000).toFixed(1)}万`
  }

  return `${value.toFixed(0)}`
}

function formatVolume(value) {
  if (!isValidNumber(value)) {
    return "--"
  }

  if (value >= 10000) {
    return `${(value / 10000).toFixed(1)}万手`
  }

  return `${value.toFixed(0)}手`
}

function getStockSecid(stock) {
  if (stock.secid) {
    return stock.secid
  }

  return `${stock.market === "SH" ? 1 : 0}.${stock.code}`
}

function getIndexSecid(indexItem) {
  const code = indexItem.code.split(".")[0]
  return `${indexItem.code.endsWith(".SH") ? 1 : 0}.${code}`
}

function buildQuoteUrl(secids) {
  const fields = "f12,f13,f14,f2,f3,f4,f5,f6,f15,f16,f17,f18,f108"
  return `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&invt=2&fields=${fields}&secids=${secids.join(",")}`
}

function buildTrendUrl(secid) {
  const fields1 = "f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11"
  const fields2 = "f51,f52,f53,f54,f55,f56,f57,f58"
  return `https://push2.eastmoney.com/api/qt/stock/trends2/get?secid=${secid}&fields1=${fields1}&fields2=${fields2}&ndays=1&iscr=0&iscca=0`
}

function buildStockMetaUrl(secid) {
  return `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=f57,f58,f127,f128,f129`
}

function requestJson(url) {
  return new Promise((resolve, reject) => {
    if (typeof wx === "undefined" || !wx.request) {
      reject(new Error("wx.request unavailable"))
      return
    }

    wx.request({
      url,
      method: "GET",
      success(response) {
        if (response.statusCode >= 200 && response.statusCode < 300 && response.data) {
          resolve(response.data)
          return
        }
        reject(new Error(`market request failed: ${response.statusCode}`))
      },
      fail(error) {
        reject(error)
      }
    })
  })
}

async function fetchEastmoneyQuotes(secids) {
  const response = await requestJson(buildQuoteUrl(secids))
  const items = response.data && Array.isArray(response.data.diff) ? response.data.diff : []
  return items.reduce((map, item) => {
    map[`${item.f13}.${item.f12}`] = item
    return map
  }, {})
}

async function fetchTrendSeries(secid) {
  const response = await requestJson(buildTrendUrl(secid))
  const trends = response.data && Array.isArray(response.data.trends) ? response.data.trends : []
  return trends
    .map((item) => {
      const parts = item.split(",")
      const label = (parts[0] || "").split(" ")[1] || parts[0]
      const value = Number(parts[2])
      if (!label || !isValidNumber(value)) {
        return null
      }

      return {
        label,
        value
      }
    })
    .filter(Boolean)
}

async function fetchStockMeta(secid) {
  const response = await requestJson(buildStockMetaUrl(secid))
  const data = response.data || {}

  return {
    industry: data.f127 || "",
    name: data.f58 || ""
  }
}

async function fetchStockMetaMap(stocks) {
  const entries = await Promise.all(stocks.map(async (stock) => {
    const secid = stock.secid || getStockSecid(stock)
    try {
      const meta = await fetchStockMeta(secid)
      return [secid, meta]
    } catch (error) {
      return [secid, {}]
    }
  }))

  return entries.reduce((map, item) => {
    map[item[0]] = item[1]
    return map
  }, {})
}

function mergeStockMeta(stock, meta = {}) {
  const shouldUseMetaName = !stock.name || stock.name === stock.code
  const shouldUseMetaIndustry = !stock.industry || stock.industry === "自选"

  return {
    ...stock,
    industry: shouldUseMetaIndustry && meta.industry ? meta.industry : stock.industry,
    name: shouldUseMetaName && meta.name ? meta.name : stock.name
  }
}

function driftValue(seed, scale = 0.32) {
  return Math.sin(Date.now() / 100000 + seed) * scale
}

function decorateIndexQuote(item, index = 0) {
  const swing = driftValue(index, 0.12)
  const change = Number((item.change + swing).toFixed(2))
  const changePoint = Number((item.changePoint + item.point * swing / 100).toFixed(2))

  return {
    ...item,
    change,
    changePoint,
    point: Number((item.point + changePoint).toFixed(2))
  }
}

function decorateIndexQuoteFromReal(item, quote) {
  if (!quote || !isValidNumber(quote.f2)) {
    return null
  }

  return {
    ...item,
    change: isValidNumber(quote.f3) ? quote.f3 : item.change,
    changePoint: isValidNumber(quote.f4) ? quote.f4 : item.changePoint,
    high: quote.f15,
    low: quote.f16,
    open: quote.f17,
    point: quote.f2,
    previousClose: quote.f18,
    turnover: formatAmount(quote.f6),
    volume: formatVolume(quote.f5)
  }
}

function decorateQuote(stock, config = {}, seed = 0) {
  const swing = driftValue(seed)
  const change = Number((stock.change + swing).toFixed(2))
  const price = Number((stock.price * (1 + swing / 100)).toFixed(2))
  const upper = Number(config.upper) || 0
  const lower = Number(config.lower) || 0
  const alertType = upper && price >= upper ? "upper" : lower && price <= lower ? "lower" : ""

  return {
    ...stock,
    price,
    change,
    upper,
    lower,
    alertType
  }
}

function decorateQuoteFromReal(stock, quote, config = {}) {
  if (!quote || !isValidNumber(quote.f2)) {
    return null
  }

  const upper = Number(config.upper) || 0
  const lower = Number(config.lower) || 0
  const price = quote.f2
  const alertType = upper && price >= upper ? "upper" : lower && price <= lower ? "lower" : ""

  return {
    ...stock,
    alertType,
    change: isValidNumber(quote.f3) ? quote.f3 : stock.change,
    high: quote.f15,
    low: quote.f16,
    open: quote.f17,
    previousClose: quote.f18,
    price,
    turnover: formatAmount(quote.f6),
    upper,
    lower,
    volume: formatVolume(quote.f5)
  }
}

function buildSectorGroups(allStocks) {
  const groupMap = allStocks.reduce((map, stock) => {
    if (!map[stock.industry]) {
      map[stock.industry] = []
    }
    map[stock.industry].push(stock)
    return map
  }, {})

  const sectors = Object.keys(groupMap).map((name) => {
    const stocks = groupMap[name]
    const change = Number((stocks.reduce((sum, item) => sum + item.change, 0) / stocks.length).toFixed(2))
    const sortedByChange = stocks.slice().sort((a, b) => b.change - a.change)
    const sortedByDrop = stocks.slice().sort((a, b) => a.change - b.change)

    return {
      name,
      change,
      leaders: sortedByChange.slice(0, 3),
      laggards: sortedByDrop.slice(0, 3)
    }
  })

  return {
    rising: sectors.slice().sort((a, b) => b.change - a.change).slice(0, 3),
    falling: sectors.slice().sort((a, b) => a.change - b.change).slice(0, 3)
  }
}

function getAllQuotes() {
  return STOCK_CATALOG.map((stock, index) => decorateQuote(stock, {}, index))
}

function decorateFutureQuote(item, index = 0) {
  const swing = driftValue(index + 60, 0.18)
  const change = Number((item.change + swing).toFixed(2))
  const changeValue = Math.round(item.price * swing / 100 + item.changeValue)

  return {
    ...item,
    change,
    changeValue,
    price: item.price + changeValue
  }
}

function decorateFutureQuoteFromReal(item, quote) {
  if (!quote || !isValidNumber(quote.f2)) {
    return null
  }

  return {
    ...item,
    change: isValidNumber(quote.f3) ? quote.f3 : item.change,
    changeValue: isValidNumber(quote.f4) ? quote.f4 : item.changeValue,
    high: quote.f15,
    low: quote.f16,
    open: quote.f17,
    openInterest: formatVolume(quote.f108),
    previousClose: quote.f18,
    price: quote.f2,
    turnover: formatAmount(quote.f6),
    volume: formatVolume(quote.f5)
  }
}

function getDashboardData() {
  const state = readState()
  const allStocks = getAllQuotes()
  const watchStocks = state.watchlist
    .map((config, index) => {
      const stock = resolveStock(config)
      return stock ? decorateQuote(stock, config, index + 20) : null
    })
    .filter(Boolean)

  return {
    indexes: MARKET_INDEXES.map((item, index) => decorateIndexQuote(item, index)),
    sectors: buildSectorGroups(allStocks),
    futures: FUTURES.map((item, index) => decorateFutureQuote(item, index)),
    stocks: watchStocks,
    state,
    updatedText: state.lastUpdated
  }
}

async function getDashboardDataAsync() {
  const fallback = getDashboardData()
  try {
    const state = readState()
    const watchBaseStocks = state.watchlist.map((item) => resolveStock(item))
    const stockMetaMap = await fetchStockMetaMap(watchBaseStocks.filter((item) => !item.industry || item.industry === "自选"))
    const resolvedWatchBaseStocks = watchBaseStocks.map((item) => mergeStockMeta(item, stockMetaMap[item.secid || getStockSecid(item)]))
    const secids = [
      ...MARKET_INDEXES.map((item) => getIndexSecid(item)),
      ...STOCK_CATALOG.map((item) => getStockSecid(item)),
      ...resolvedWatchBaseStocks.map((item) => getStockSecid(item)),
      ...FUTURES.map((item) => item.secid)
    ]
    const quotes = await fetchEastmoneyQuotes(secids)
    const allStocks = STOCK_CATALOG.map((stock) => {
      return decorateQuoteFromReal(stock, quotes[getStockSecid(stock)], {}) || decorateQuote(stock, {}, STOCK_CATALOG.indexOf(stock))
    })
    const watchStocks = state.watchlist
      .map((config, index) => {
        const baseStock = resolvedWatchBaseStocks.find((item) => item.code === config.code)
        const stock = baseStock || resolveStock(config)
        if (!stock) {
          return null
        }
        return decorateQuoteFromReal(stock, quotes[getStockSecid(stock)], config) || decorateQuote(stock, config, index + 20)
      })
      .filter(Boolean)

    return {
      ...fallback,
      indexes: MARKET_INDEXES.map((item, index) => {
        return decorateIndexQuoteFromReal(item, quotes[getIndexSecid(item)]) || decorateIndexQuote(item, index)
      }),
      sectors: buildSectorGroups(allStocks),
      futures: FUTURES.map((item, index) => {
        return decorateFutureQuoteFromReal(item, quotes[item.secid]) || decorateFutureQuote(item, index)
      }),
      source: "real",
      stocks: watchStocks,
      updatedText: todayText()
    }
  } catch (error) {
    return {
      ...fallback,
      source: "fallback"
    }
  }
}

function buildIndexSeries(indexItem, quote, seed = 0) {
  const count = 48
  const previousClose = quote.point - quote.changePoint
  const startPoint = previousClose + quote.changePoint * 0.12

  return Array.from({ length: count }).map((_, index) => {
    const progress = index / (count - 1)
    const wave = Math.sin(index * 0.42 + seed) * indexItem.point * 0.0018
    const pulse = Math.cos(index * 0.18 + seed) * indexItem.point * 0.0009
    const value = startPoint + quote.changePoint * progress + wave + pulse
    const hour = index < 24 ? 9 + Math.floor((30 + index * 5) / 60) : 13 + Math.floor((index - 24) * 5 / 60)
    const minute = index < 24 ? (30 + index * 5) % 60 : ((index - 24) * 5) % 60

    return {
      label: `${hour}:${`${minute}`.padStart(2, "0")}`,
      value: Number(value.toFixed(2))
    }
  })
}

function buildValueSeries(baseValue, changeValue, seed = 0, stepScale = 0.0018) {
  const count = 48
  const startValue = baseValue - changeValue * 0.88

  return Array.from({ length: count }).map((_, index) => {
    const progress = index / (count - 1)
    const wave = Math.sin(index * 0.44 + seed) * baseValue * stepScale
    const pulse = Math.cos(index * 0.16 + seed) * baseValue * stepScale * 0.46
    const value = startValue + changeValue * progress + wave + pulse
    const hour = index < 24 ? 9 + Math.floor((30 + index * 5) / 60) : 13 + Math.floor((index - 24) * 5 / 60)
    const minute = index < 24 ? (30 + index * 5) % 60 : ((index - 24) * 5) % 60

    return {
      label: `${hour}:${`${minute}`.padStart(2, "0")}`,
      value: Number(value.toFixed(2))
    }
  })
}

function getIndexBreadth(code, change) {
  const baseMap = {
    "000001.SH": { total: 2250, risingBase: 1320 },
    "399001.SZ": { total: 2870, risingBase: 1410 },
    "399006.SZ": { total: 1350, risingBase: 760 }
  }
  const base = baseMap[code] || baseMap["000001.SH"]
  const rising = Math.max(120, Math.min(base.total - 120, Math.round(base.risingBase + change * 120)))

  return {
    falling: base.total - rising,
    flat: Math.round(base.total * 0.035),
    rising
  }
}

function getIndexDetail(code) {
  const indexItem = findIndex(code)
  const indexPosition = MARKET_INDEXES.findIndex((item) => item.code === indexItem.code)
  const quote = decorateIndexQuote(indexItem, Math.max(0, indexPosition))
  const previousClose = Number((quote.point - quote.changePoint).toFixed(2))
  const amplitude = Number((Math.abs(quote.change) * 1.8 + 0.62).toFixed(2))
  const high = Number((Math.max(quote.point, previousClose) + indexItem.point * amplitude / 200).toFixed(2))
  const low = Number((Math.min(quote.point, previousClose) - indexItem.point * amplitude / 240).toFixed(2))
  const breadth = getIndexBreadth(indexItem.code, quote.change)
  const allStocks = getAllQuotes()
  const sectors = buildSectorGroups(allStocks)

  return {
    ...quote,
    amplitude,
    breadth,
    high,
    low,
    previousClose,
    relatedSectors: sectors.rising.slice(0, 3),
    series: buildIndexSeries(indexItem, quote, indexPosition + 4),
    turnover: `${Math.round(indexItem.point * (indexPosition + 5) * 1.7)}亿`,
    updatedText: todayText(),
    volume: `${Math.round(indexItem.point * (indexPosition + 9) * 12)}万手`
  }
}

async function getIndexDetailAsync(code) {
  const fallback = getIndexDetail(code)
  try {
    const indexItem = findIndex(code)
    const indexPosition = MARKET_INDEXES.findIndex((item) => item.code === indexItem.code)
    const stockSecids = STOCK_CATALOG.map((item) => getStockSecid(item))
    const quotes = await fetchEastmoneyQuotes([getIndexSecid(indexItem), ...stockSecids])
    const quote = decorateIndexQuoteFromReal(indexItem, quotes[getIndexSecid(indexItem)])
    if (!quote) {
      return fallback
    }

    const previousClose = isValidNumber(quote.previousClose) ? quote.previousClose : Number((quote.point - quote.changePoint).toFixed(2))
    const high = isValidNumber(quote.high) ? quote.high : fallback.high
    const low = isValidNumber(quote.low) ? quote.low : fallback.low
    const amplitude = previousClose ? Number((((high - low) / previousClose) * 100).toFixed(2)) : fallback.amplitude
    const allStocks = STOCK_CATALOG.map((stock) => {
      return decorateQuoteFromReal(stock, quotes[getStockSecid(stock)], {}) || decorateQuote(stock, {}, STOCK_CATALOG.indexOf(stock))
    })
    const sectors = buildSectorGroups(allStocks)

    const realSeries = await fetchTrendSeries(getIndexSecid(indexItem))

    return {
      ...fallback,
      ...quote,
      amplitude,
      breadth: getIndexBreadth(indexItem.code, quote.change),
      high,
      low,
      previousClose,
      relatedSectors: sectors.rising.slice(0, 3),
      series: realSeries.length ? realSeries : buildValueSeries(quote.point, quote.changePoint, indexPosition + 4, 0.0014),
      turnover: quote.turnover,
      updatedText: todayText(),
      volume: quote.volume
    }
  } catch (error) {
    return fallback
  }
}

function getSectorDetail(name) {
  const allStocks = getAllQuotes()
  const stocks = allStocks.filter((item) => item.industry === name)
  const change = stocks.length ? Number((stocks.reduce((sum, item) => sum + item.change, 0) / stocks.length).toFixed(2)) : 0
  const sortedByChange = stocks.slice().sort((a, b) => b.change - a.change)
  const turnoverNumber = stocks.reduce((sum, item) => sum + parseFloat(item.turnover), 0)

  return {
    name,
    change,
    fallingCount: stocks.filter((item) => item.change < 0).length,
    leaderStocks: sortedByChange.slice(0, 3),
    laggardStocks: sortedByChange.slice().reverse().slice(0, 3),
    stocks: sortedByChange,
    turnover: `${turnoverNumber.toFixed(1)}亿`,
    updatedText: todayText(),
    risingCount: stocks.filter((item) => item.change >= 0).length
  }
}

async function getSectorDetailAsync(name) {
  const fallback = getSectorDetail(name)
  try {
    const quotes = await fetchEastmoneyQuotes(STOCK_CATALOG.map((item) => getStockSecid(item)))
    const allStocks = STOCK_CATALOG.map((stock) => {
      return decorateQuoteFromReal(stock, quotes[getStockSecid(stock)], {}) || decorateQuote(stock, {}, STOCK_CATALOG.indexOf(stock))
    })
    const stocks = allStocks.filter((item) => item.industry === name)
    if (!stocks.length) {
      return fallback
    }

    const change = Number((stocks.reduce((sum, item) => sum + item.change, 0) / stocks.length).toFixed(2))
    const sortedByChange = stocks.slice().sort((a, b) => b.change - a.change)
    const turnoverNumber = stocks.reduce((sum, item) => {
      const raw = `${item.turnover}`.replace("亿", "")
      return sum + (Number(raw) || 0)
    }, 0)

    return {
      ...fallback,
      change,
      fallingCount: stocks.filter((item) => item.change < 0).length,
      leaderStocks: sortedByChange.slice(0, 3),
      laggardStocks: sortedByChange.slice().reverse().slice(0, 3),
      source: "real",
      stocks: sortedByChange,
      turnover: `${turnoverNumber.toFixed(1)}亿`,
      updatedText: todayText(),
      risingCount: stocks.filter((item) => item.change >= 0).length
    }
  } catch (error) {
    return fallback
  }
}

function getStockDetail(code) {
  const state = readState()
  const stateConfig = state.watchlist.find((item) => item.code === code)
  const stock = stateConfig ? resolveStock(stateConfig) : findStock(code) || resolveStock({ code })
  const config = stateConfig || findDefaultWatch(stock.code)
  const stockIndex = Math.max(0, STOCK_CATALOG.findIndex((item) => item.code === stock.code))
  const quote = decorateQuote(stock, config, stockIndex + 12)
  const previousClose = Number((quote.price / (1 + quote.change / 100)).toFixed(2))
  const amplitude = Number((Math.abs(quote.change) * 1.7 + 0.88).toFixed(2))
  const high = Number((Math.max(quote.price, previousClose) * (1 + amplitude / 260)).toFixed(2))
  const low = Number((Math.min(quote.price, previousClose) * (1 - amplitude / 280)).toFixed(2))
  const peers = getAllQuotes()
    .filter((item) => item.industry === quote.industry && item.code !== quote.code)
    .sort((a, b) => b.change - a.change)
    .slice(0, 5)

  return {
    ...quote,
    amplitude,
    high,
    low,
    peers,
    previousClose,
    series: buildValueSeries(quote.price, quote.price - previousClose, stockIndex + 18, 0.0042),
    updatedText: todayText(),
    volume: `${Math.round(quote.price * (stockIndex + 8) * 2.6)}万手`
  }
}

async function getStockDetailAsync(code) {
  const fallback = getStockDetail(code)
  try {
    const state = readState()
    const stateConfig = state.watchlist.find((item) => item.code === code)
    const stock = stateConfig ? resolveStock(stateConfig) : findStock(code) || resolveStock({ code })
    const config = stateConfig || findDefaultWatch(stock.code)
    const peerStocks = STOCK_CATALOG.filter((item) => item.industry === stock.industry)
    const quoteTargets = peerStocks.some((item) => item.code === stock.code) ? peerStocks : [stock].concat(peerStocks)
    const quotes = await fetchEastmoneyQuotes(quoteTargets.map((item) => getStockSecid(item)))
    const quote = decorateQuoteFromReal(stock, quotes[getStockSecid(stock)], config)
    if (!quote) {
      return fallback
    }
    const meta = await fetchStockMeta(getStockSecid(stock)).catch(() => ({}))
    const stockMeta = mergeStockMeta(stock, meta)
    quote.industry = stockMeta.industry
    quote.name = stockMeta.name === stock.code && quotes[getStockSecid(stock)] && quotes[getStockSecid(stock)].f14 ? quotes[getStockSecid(stock)].f14 : stockMeta.name

    const previousClose = isValidNumber(quote.previousClose) ? quote.previousClose : fallback.previousClose
    const high = isValidNumber(quote.high) ? quote.high : fallback.high
    const low = isValidNumber(quote.low) ? quote.low : fallback.low
    const amplitude = previousClose ? Number((((high - low) / previousClose) * 100).toFixed(2)) : fallback.amplitude
    const peers = peerStocks
      .filter((item) => item.code !== quote.code)
      .map((item) => decorateQuoteFromReal(item, quotes[getStockSecid(item)], {}) || decorateQuote(item, {}, STOCK_CATALOG.indexOf(item)))
      .sort((a, b) => b.change - a.change)
      .slice(0, 5)

    const realSeries = await fetchTrendSeries(getStockSecid(stock))

    return {
      ...fallback,
      ...quote,
      amplitude,
      high,
      low,
      peers,
      previousClose,
      series: realSeries.length ? realSeries : buildValueSeries(quote.price, quote.price - previousClose, STOCK_CATALOG.findIndex((item) => item.code === quote.code) + 18, 0.0042),
      updatedText: todayText(),
      volume: quote.volume
    }
  } catch (error) {
    return fallback
  }
}

function getFutureDetail(code) {
  const future = findFuture(code)
  const futureIndex = FUTURES.findIndex((item) => item.code === future.code)
  const quote = decorateFutureQuote(future, Math.max(0, futureIndex))
  const previousClose = quote.price - quote.changeValue
  const amplitude = Number((Math.abs(quote.change) * 1.6 + 0.72).toFixed(2))

  return {
    ...quote,
    amplitude,
    high: Math.round(Math.max(quote.price, previousClose) + future.price * amplitude / 180),
    low: Math.round(Math.min(quote.price, previousClose) - future.price * amplitude / 220),
    openInterest: `${Math.round(future.price / 2.9)}手`,
    previousClose,
    series: buildValueSeries(quote.price, quote.changeValue, futureIndex + 80, 0.0015),
    updatedText: todayText(),
    volume: `${Math.round(future.price / 1.6)}手`
  }
}

async function getFutureDetailAsync(code) {
  const fallback = getFutureDetail(code)
  try {
    const future = findFuture(code)
    const quotes = await fetchEastmoneyQuotes([future.secid])
    const quote = decorateFutureQuoteFromReal(future, quotes[future.secid])
    if (!quote) {
      return fallback
    }

    const previousClose = isValidNumber(quote.previousClose) ? quote.previousClose : quote.price - quote.changeValue
    const high = isValidNumber(quote.high) ? quote.high : fallback.high
    const low = isValidNumber(quote.low) ? quote.low : fallback.low
    const amplitude = previousClose ? Number((((high - low) / previousClose) * 100).toFixed(2)) : fallback.amplitude

    const realSeries = await fetchTrendSeries(future.secid)

    return {
      ...fallback,
      ...quote,
      amplitude,
      high,
      low,
      openInterest: quote.openInterest || fallback.openInterest,
      previousClose,
      series: realSeries.length ? realSeries : buildValueSeries(quote.price, quote.changeValue, 80, 0.0015),
      updatedText: todayText(),
      volume: quote.volume || fallback.volume
    }
  } catch (error) {
    return fallback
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

function normalizeSearchKeyword(keyword) {
  return `${keyword || ""}`.trim()
}

function buildSearchUrl(keyword) {
  return `https://searchapi.eastmoney.com/api/suggest/get?input=${encodeURIComponent(keyword)}&type=14&token=D43BF722C8E33BDC906FB84D85E326E8`
}

function parseSearchItem(item) {
  const secid = item.QuoteID || `${item.MktNum || item.MarketType}.${item.Code}`
  return {
    code: item.Code,
    industry: "自选",
    market: inferMarketFromSecid(secid),
    name: item.Name,
    price: "--",
    secid,
    turnover: "--",
    change: 0
  }
}

async function searchStocksAsync(keyword) {
  const value = normalizeSearchKeyword(keyword)
  if (!value) {
    return searchStocks("")
  }

  const localResults = searchStocks(value)
  try {
    const response = await requestJson(buildSearchUrl(value))
    const rawItems = response.QuotationCodeTable && Array.isArray(response.QuotationCodeTable.Data)
      ? response.QuotationCodeTable.Data
      : []
    const searchResults = rawItems
      .filter((item) => item.Classify === "AStock" && item.Code && item.Name)
      .map((item) => parseSearchItem(item))
    const mergedMap = {}

    localResults.concat(searchResults).forEach((item) => {
      mergedMap[item.code] = {
        ...item,
        secid: item.secid || getStockSecid(item)
      }
    })

    const merged = Object.keys(mergedMap).map((code) => mergedMap[code])
    if (!merged.length) {
      return []
    }

    try {
      const stockMetaMap = await fetchStockMetaMap(merged.filter((item) => !item.industry || item.industry === "自选"))
      const quotes = await fetchEastmoneyQuotes(merged.map((item) => item.secid || getStockSecid(item)))
      return merged.map((item) => {
        const stock = mergeStockMeta(item, stockMetaMap[item.secid || getStockSecid(item)])
        return decorateQuoteFromReal(stock, quotes[stock.secid || getStockSecid(stock)], {}) || stock
      })
    } catch (error) {
      const stockMetaMap = await fetchStockMetaMap(merged.filter((item) => !item.industry || item.industry === "自选"))
      return merged.map((item) => mergeStockMeta(item, stockMetaMap[item.secid || getStockSecid(item)]))
    }
  } catch (error) {
    return localResults
  }
}

function addStock(code) {
  const state = readState()
  const stockInput = typeof code === "string" ? { code } : code
  const stock = resolveStock(stockInput)
  const defaultWatch = findDefaultWatch(stock.code)
  if (!stock || state.watchlist.some((item) => item.code === stock.code)) {
    return state
  }

  state.watchlist.unshift({
    code: stock.code,
    industry: stock.industry || "",
    market: stock.market || "",
    name: stock.name || "",
    secid: stock.secid || getStockSecid(stock),
    upper: defaultWatch.upper || 0,
    lower: defaultWatch.lower || 0
  })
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

function getWatchlistState() {
  return readState()
}

module.exports = {
  addStock,
  getDashboardData,
  getDashboardDataAsync,
  getFutureDetail,
  getFutureDetailAsync,
  getIndexDetail,
  getIndexDetailAsync,
  getSectorDetail,
  getSectorDetailAsync,
  getStockDetail,
  getStockDetailAsync,
  getWatchlistState,
  refreshDashboardData,
  removeStock,
  searchStocks,
  searchStocksAsync,
  updateAlert
}
