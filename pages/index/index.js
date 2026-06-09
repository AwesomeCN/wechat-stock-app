const market = require("../../utils/market")

Page({
  data: {
    activeFilter: "all",
    addKeyword: "",
    alerts: [],
    candidates: [],
    filters: [
      { label: "全部", value: "all" },
      { label: "上涨", value: "up" },
      { label: "下跌", value: "down" },
      { label: "提醒", value: "alert" }
    ],
    indexes: [],
    keyword: "",
    marketMoodClass: "up",
    showAddSheet: false,
    stocks: [],
    summary: {
      alertCount: 0,
      avgChangeText: "+0.00%",
      downCount: 0,
      upCount: 0
    },
    updatedText: "",
    visibleStocks: []
  },

  onLoad() {
    this.loadDashboard()
  },

  loadDashboard(refresh = false) {
    const data = refresh ? market.refreshDashboardData() : market.getDashboardData()
    const stocks = data.stocks.map((item) => this.decorateStock(item))
    const indexes = data.indexes.map((item) => this.decorateIndex(item))
    const alerts = stocks
      .filter((item) => item.alertType)
      .map((item) => ({
        code: item.code,
        name: item.name,
        alertText: item.alertType === "upper" ? `上破 ${item.upper}` : `下破 ${item.lower}`
      }))
    const summary = this.buildSummary(stocks, alerts)

    this.setData(
      {
        alerts,
        candidates: market.searchStocks(this.data.addKeyword),
        indexes,
        marketMoodClass: summary.avgChange >= 0 ? "up" : "down",
        stocks,
        summary,
        updatedText: data.updatedText
      },
      () => this.applyFilters()
    )
  },

  decorateIndex(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`
    }
  },

  decorateStock(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`
    }
  },

  buildSummary(stocks, alerts) {
    const upCount = stocks.filter((item) => item.change >= 0).length
    const downCount = stocks.length - upCount
    const avgChange = stocks.length ? stocks.reduce((sum, item) => sum + item.change, 0) / stocks.length : 0

    return {
      alertCount: alerts.length,
      avgChange,
      avgChangeText: `${avgChange >= 0 ? "+" : ""}${avgChange.toFixed(2)}%`,
      downCount,
      upCount
    }
  },

  applyFilters() {
    const keyword = this.data.keyword.trim().toLowerCase()
    let visibleStocks = this.data.stocks

    if (keyword) {
      visibleStocks = visibleStocks.filter((item) => {
        return item.code.includes(keyword) || item.name.toLowerCase().includes(keyword) || item.industry.toLowerCase().includes(keyword)
      })
    }

    if (this.data.activeFilter === "up") {
      visibleStocks = visibleStocks.filter((item) => item.change >= 0)
    }

    if (this.data.activeFilter === "down") {
      visibleStocks = visibleStocks.filter((item) => item.change < 0)
    }

    if (this.data.activeFilter === "alert") {
      visibleStocks = visibleStocks.filter((item) => item.alertType)
    }

    this.setData({ visibleStocks })
  },

  handleRefresh() {
    wx.showLoading({ title: "刷新中" })
    this.loadDashboard(true)
    wx.hideLoading()
  },

  handleKeywordInput(event) {
    this.setData({ keyword: event.detail.value }, () => this.applyFilters())
  },

  handleFilterChange(event) {
    this.setData({ activeFilter: event.currentTarget.dataset.value }, () => this.applyFilters())
  },

  handleOpenAdd() {
    this.setData({
      showAddSheet: true,
      candidates: market.searchStocks(this.data.addKeyword)
    })
  },

  handleCloseAdd() {
    this.setData({ showAddSheet: false })
  },

  handleAddKeywordInput(event) {
    const addKeyword = event.detail.value
    this.setData({
      addKeyword,
      candidates: market.searchStocks(addKeyword)
    })
  },

  handleAddStock(event) {
    market.addStock(event.currentTarget.dataset.code)
    this.setData({ showAddSheet: false, addKeyword: "" }, () => this.loadDashboard())
  },

  handleRemove(event) {
    market.removeStock(event.currentTarget.dataset.code)
    this.loadDashboard()
  },

  handleAlertBlur(event) {
    const { code, field } = event.currentTarget.dataset
    market.updateAlert(code, field, event.detail.value)
    this.loadDashboard()
  }
})
