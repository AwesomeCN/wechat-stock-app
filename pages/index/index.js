const market = require("../../utils/market")
const user = require("../../utils/user")

const DASHBOARD_REFRESH_INTERVAL = 15000

Page({
  data: {
    activeStockFilter: "all",
    addKeyword: "",
    alerts: [],
    candidates: [],
    candidateEmptyText: "",
    futures: [],
    indexes: [],
    keyword: "",
    marketMoodClass: "up",
    marketSourceText: "备用行情",
    accountText: "未登录",
    saveModeText: "本地保存",
    sectors: {
      falling: [],
      rising: []
    },
    showAddSheet: false,
    stockFilters: [
      { label: "全部", value: "all" },
      { label: "上涨", value: "up" },
      { label: "下跌", value: "down" },
      { label: "提醒", value: "alert" }
    ],
    stocks: [],
    summary: {
      alertCount: 0,
      avgIndexText: "+0.00%",
      downCount: 0,
      upCount: 0,
      watchCount: 0
    },
    updatedText: "",
    visibleStocks: []
  },

  onLoad() {
    this.refreshAccount()
  },

  onShow() {
    this.selectTabBar(0)
    this.loadDashboard(true)
    this.startAutoRefresh()
  },

  onHide() {
    this.stopAutoRefresh()
  },

  onUnload() {
    this.stopAutoRefresh()
  },

  async onPullDownRefresh() {
    await this.loadDashboard(true)
    wx.stopPullDownRefresh()
  },

  selectTabBar(index) {
    if (typeof this.getTabBar === "function" && this.getTabBar()) {
      this.getTabBar().setData({ selected: index })
    }
  },

  startAutoRefresh() {
    this.stopAutoRefresh()
    this.refreshTimer = setInterval(() => {
      this.loadDashboard(true)
    }, DASHBOARD_REFRESH_INTERVAL)
  },

  stopAutoRefresh() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
  },

  refreshAccount() {
    const currentUser = user.readUser()
    if (!currentUser || !currentUser.openid) {
      this.setData({
        accountText: "未登录",
        saveModeText: "本地保存"
      })
      return
    }

    this.setData({
      accountText: currentUser.isCloud ? "已登录" : "开发身份",
      saveModeText: currentUser.isCloud ? "云端同步" : "本地保存"
    })
  },

  async ensureUserAndSave() {
    await user.ensureLogin()
    const result = await user.saveWatchlistState(market.getWatchlistState())
    this.setData({
      accountText: result.user.isCloud ? "已登录" : "开发身份",
      saveModeText: result.mode === "cloud" ? "云端同步" : "本地保存"
    })
    return result
  },

  async loadDashboard(refresh = false) {
    if (refresh) {
      market.refreshDashboardData()
    }
    const data = await market.getDashboardDataAsync()
    const indexes = data.indexes.map((item) => this.decorateIndex(item))
    const futures = data.futures.map((item) => this.decorateFuture(item))
    const stocks = data.stocks.map((item) => this.decorateStock(item))
    const sectors = {
      rising: data.sectors.rising.map((item) => this.decorateSector(item, "up")),
      falling: data.sectors.falling.map((item) => this.decorateSector(item, "down"))
    }
    const alerts = stocks
      .filter((item) => item.alertType)
      .map((item) => ({
        code: item.code,
        name: item.name,
        alertText: item.alertType === "upper" ? `上破 ${item.upper}` : `下破 ${item.lower}`
      }))
    const summary = this.buildSummary(indexes, stocks, alerts)

    this.setData(
      {
        alerts,
        candidates: this.data.candidates,
        futures,
        indexes,
        marketMoodClass: summary.avgIndex >= 0 ? "up" : "down",
        marketSourceText: data.source === "real" ? "真实行情" : "备用行情",
        sectors,
        stocks,
        summary,
        updatedText: data.updatedText
      },
      () => this.applyStockFilters()
    )
  },

  decorateIndex(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changePointText: `${item.changePoint >= 0 ? "+" : ""}${item.changePoint.toFixed(2)}`,
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`,
      pointText: item.point.toFixed(2)
    }
  },

  decorateFuture(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`,
      changeValueText: `${item.changeValue >= 0 ? "+" : ""}${item.changeValue}`,
      priceText: `${item.price}`
    }
  },

  decorateSector(item, direction) {
    const stockList = direction === "up" ? item.leaders : item.laggards
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`,
      stocks: stockList.map((stock) => this.decorateStock(stock))
    }
  },

  decorateStock(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`,
      priceText: item.price.toFixed(2),
      statusText: item.alertType ? "触发提醒" : "监控中"
    }
  },

  buildSummary(indexes, stocks, alerts) {
    const avgIndex = indexes.length ? indexes.reduce((sum, item) => sum + item.change, 0) / indexes.length : 0
    const upCount = stocks.filter((item) => item.change >= 0).length
    const downCount = stocks.length - upCount

    return {
      alertCount: alerts.length,
      avgIndex,
      avgIndexText: `${avgIndex >= 0 ? "+" : ""}${avgIndex.toFixed(2)}%`,
      downCount,
      upCount,
      watchCount: stocks.length
    }
  },

  applyStockFilters() {
    const keyword = this.data.keyword.trim().toLowerCase()
    let visibleStocks = this.data.stocks

    if (keyword) {
      visibleStocks = visibleStocks.filter((item) => {
        return item.code.includes(keyword) || item.name.toLowerCase().includes(keyword) || item.industry.toLowerCase().includes(keyword)
      })
    }

    if (this.data.activeStockFilter === "up") {
      visibleStocks = visibleStocks.filter((item) => item.change >= 0)
    }

    if (this.data.activeStockFilter === "down") {
      visibleStocks = visibleStocks.filter((item) => item.change < 0)
    }

    if (this.data.activeStockFilter === "alert") {
      visibleStocks = visibleStocks.filter((item) => item.alertType)
    }

    this.setData({ visibleStocks })
  },

  handleOpenIndexDetail(event) {
    wx.navigateTo({
      url: `/pages/index-detail/index-detail?code=${event.currentTarget.dataset.code}`
    })
  },

  handleOpenFutureDetail(event) {
    wx.navigateTo({
      url: `/pages/future-detail/future-detail?code=${event.currentTarget.dataset.code}`
    })
  },

  handleOpenSectorDetail(event) {
    wx.navigateTo({
      url: `/pages/sector-detail/sector-detail?name=${encodeURIComponent(event.currentTarget.dataset.name)}`
    })
  },

  handleOpenStockDetail(event) {
    wx.navigateTo({
      url: `/pages/stock-detail/stock-detail?code=${event.currentTarget.dataset.code}`
    })
  },

  handleStopTap() {},

  handleKeywordInput(event) {
    this.setData({ keyword: event.detail.value }, () => this.applyStockFilters())
  },

  handleStockFilterChange(event) {
    this.setData({ activeStockFilter: event.currentTarget.dataset.value }, () => this.applyStockFilters())
  },

  handleOpenAdd() {
    this.setData({ showAddSheet: true }, () => this.searchCandidates(this.data.addKeyword))
  },

  handleCloseAdd() {
    this.setData({ showAddSheet: false })
  },

  handleAddKeywordInput(event) {
    const addKeyword = event.detail.value
    this.setData({ addKeyword }, () => this.searchCandidates(addKeyword))
  },

  async handleAddStock(event) {
    const { code, industry, market: stockMarket, name, secid } = event.currentTarget.dataset
    market.addStock({
      code,
      industry,
      market: stockMarket,
      name,
      secid
    })
    await this.ensureUserAndSave()
    this.setData({ showAddSheet: false, addKeyword: "" }, () => this.loadDashboard())
  },

  async searchCandidates(keyword) {
    const searchId = Date.now()
    this.latestSearchId = searchId
    this.setData({ candidateEmptyText: "搜索中..." })
    const candidates = await market.searchStocksAsync(keyword)
    if (this.latestSearchId !== searchId) {
      return
    }
    this.setData({
      candidates: candidates.map((item) => ({
        ...item,
        priceText: typeof item.price === "number" && item.price > 0 ? item.price.toFixed(2) : "可添加"
      })),
      candidateEmptyText: candidates.length ? "" : "未找到股票，请尝试输入完整名称或 6 位代码"
    })
  },

  async handleRemove(event) {
    market.removeStock(event.currentTarget.dataset.code)
    await this.ensureUserAndSave()
    this.loadDashboard()
  },

  async handleMonitorBlur(event) {
    const { code, field } = event.currentTarget.dataset
    market.updateAlert(code, field, event.detail.value)
    await this.ensureUserAndSave()
    this.loadDashboard()
  },

  async handleEnableSubscribe() {
    const result = await user.enableAlertSubscribe()
    this.refreshAccount()

    if (!result.templateId) {
      wx.showToast({
        icon: "none",
        title: "需配置订阅模板ID"
      })
      return
    }

    wx.showToast({
      icon: result.subscribe.enabled ? "success" : "none",
      title: result.subscribe.enabled ? "提醒已开启" : "未获得授权"
    })
  }
})
