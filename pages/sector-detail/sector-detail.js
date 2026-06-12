const market = require("../../utils/market")

Page({
  data: {
    detail: {
      leaderStocks: [],
      laggardStocks: [],
      stocks: []
    },
    name: ""
  },

  onLoad(options) {
    this.setData({ name: decodeURIComponent(options.name || "") })
    this.loadDetail()
  },

  async loadDetail() {
    const detail = this.decorateDetail(await market.getSectorDetailAsync(this.data.name))
    wx.setNavigationBarTitle({ title: detail.name })
    this.setData({ detail })
  },

  decorateStock(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`,
      priceText: item.price.toFixed(2)
    }
  },

  decorateDetail(detail) {
    return {
      ...detail,
      changeClass: detail.change >= 0 ? "up" : "down",
      changeText: `${detail.change >= 0 ? "+" : ""}${detail.change.toFixed(2)}%`,
      leaderStocks: detail.leaderStocks.map((item) => this.decorateStock(item)),
      laggardStocks: detail.laggardStocks.map((item) => this.decorateStock(item)),
      stocks: detail.stocks.map((item) => this.decorateStock(item))
    }
  },

  handleOpenStock(event) {
    wx.navigateTo({
      url: `/pages/stock-detail/stock-detail?code=${event.currentTarget.dataset.code}`
    })
  }
})
