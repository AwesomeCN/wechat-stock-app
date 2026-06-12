const ai = require("../../utils/ai")
const market = require("../../utils/market")

const STOCK_REFRESH_INTERVAL = 30000

Page({
  data: {
    analysis: null,
    loading: false,
    selectedCodeText: "暂无自选股",
    selectedIndex: 0,
    selectedNameText: "暂无自选股",
    selectedStock: null,
    stockNames: [],
    stocks: [],
    updatedText: ""
  },

  onShow() {
    this.selectTabBar(1)
    this.loadStocks(true)
    this.startAutoRefresh()
  },

  onHide() {
    this.stopAutoRefresh()
  },

  onUnload() {
    this.stopAutoRefresh()
  },

  async onPullDownRefresh() {
    await this.loadStocks(true)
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
      this.loadStocks(true, true)
    }, STOCK_REFRESH_INTERVAL)
  },

  stopAutoRefresh() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
  },

  async loadStocks(refresh = false, silent = false) {
    if (!silent) {
      this.setData({ loading: true })
    }
    if (refresh) {
      market.refreshDashboardData()
    }
    const dashboard = await market.getDashboardDataAsync()
    const stocks = dashboard.stocks.map((item) => ({
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`,
      priceText: item.price.toFixed(2)
    }))
    const selectedIndex = Math.min(this.data.selectedIndex, Math.max(stocks.length - 1, 0))
    const selectedStock = stocks[selectedIndex] || null

    const analysis = this.data.analysis && selectedStock ? ai.buildStockAnalysis(selectedStock) : this.data.analysis

    this.setData({
      analysis,
      loading: false,
      selectedCodeText: selectedStock ? `${selectedStock.market}${selectedStock.code} · ${selectedStock.industry}` : "暂无自选股",
      selectedIndex,
      selectedNameText: selectedStock ? selectedStock.name : "暂无自选股",
      selectedStock,
      stockNames: stocks.map((item) => `${item.name} ${item.code}`),
      stocks,
      updatedText: dashboard.updatedText
    }, () => {
      if (selectedStock && !this.data.analysis) {
        this.handleAnalyze()
      }
    })
  },

  handleStockChange(event) {
    const selectedIndex = Number(event.detail.value)
    const selectedStock = this.data.stocks[selectedIndex]
    this.setData({
      analysis: null,
      selectedCodeText: selectedStock ? `${selectedStock.market}${selectedStock.code} · ${selectedStock.industry}` : "暂无自选股",
      selectedIndex,
      selectedNameText: selectedStock ? selectedStock.name : "暂无自选股",
      selectedStock
    })
  },

  handleAnalyze() {
    if (!this.data.selectedStock) {
      wx.showToast({
        icon: "none",
        title: "暂无可分析个股"
      })
      return
    }

    this.setData({
      analysis: ai.buildStockAnalysis(this.data.selectedStock)
    })
  },

  handleOpenStockDetail() {
    if (!this.data.selectedStock) {
      return
    }
    wx.navigateTo({
      url: `/pages/stock-detail/stock-detail?code=${this.data.selectedStock.code}`
    })
  }
})
