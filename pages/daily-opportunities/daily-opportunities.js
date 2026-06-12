const ai = require("../../utils/ai")
const market = require("../../utils/market")

const OPPORTUNITY_REFRESH_INTERVAL = 60000

Page({
  data: {
    loading: false,
    report: {
      newsItems: [],
      riskItems: [],
      sectorPicks: [],
      stockPicks: []
    }
  },

  onShow() {
    this.selectTabBar(2)
    this.loadReport(true)
    this.startAutoRefresh()
  },

  onHide() {
    this.stopAutoRefresh()
  },

  onUnload() {
    this.stopAutoRefresh()
  },

  async onPullDownRefresh() {
    await this.loadReport(true)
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
      this.loadReport(true, true)
    }, OPPORTUNITY_REFRESH_INTERVAL)
  },

  stopAutoRefresh() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
  },

  async loadReport(refresh = false, silent = false) {
    if (!silent) {
      this.setData({ loading: true })
    }
    if (refresh) {
      market.refreshDashboardData()
    }
    const dashboard = await market.getDashboardDataAsync()
    this.setData({
      loading: false,
      report: ai.buildDailyOpportunities(dashboard)
    })
  },

  handleOpenSector(event) {
    wx.navigateTo({
      url: `/pages/sector-detail/sector-detail?name=${encodeURIComponent(event.currentTarget.dataset.name)}`
    })
  },

  handleOpenStock(event) {
    wx.navigateTo({
      url: `/pages/stock-detail/stock-detail?code=${event.currentTarget.dataset.code}`
    })
  }
})
