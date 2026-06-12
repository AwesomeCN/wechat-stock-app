const market = require("../../utils/market")

Page({
  data: {
    code: "",
    detail: {
      peers: []
    }
  },

  onLoad(options) {
    this.setData({ code: options.code || "600519" })
    this.loadDetail()
  },

  onReady() {
    this.drawChart()
    this.refreshTimer = setInterval(() => {
      this.loadDetail()
    }, 5000)
  },

  onUnload() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
    }
  },

  async loadDetail() {
    const detail = this.decorateDetail(await market.getStockDetailAsync(this.data.code))
    wx.setNavigationBarTitle({ title: detail.name })
    this.setData({ detail }, () => this.drawChart())
  },

  decorateStock(item) {
    return {
      ...item,
      changeClass: item.change >= 0 ? "up" : "down",
      changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`
    }
  },

  decorateDetail(detail) {
    return {
      ...detail,
      amplitudeText: `${detail.amplitude.toFixed(2)}%`,
      changeClass: detail.change >= 0 ? "up" : "down",
      changeText: `${detail.change >= 0 ? "+" : ""}${detail.change.toFixed(2)}%`,
      highText: detail.high.toFixed(2),
      lowText: detail.low.toFixed(2),
      peers: detail.peers.map((item) => this.decorateStock(item)),
      previousCloseText: detail.previousClose.toFixed(2),
      priceText: detail.price.toFixed(2),
      statusText: detail.alertType ? "已触发提醒" : "监控中"
    }
  },

  drawChart() {
    this.drawSeries("stockChart", this.data.detail.series || [], this.data.detail.change >= 0)
  },

  drawSeries(canvasId, series, isUp) {
    if (!series.length) {
      return
    }

    const systemInfo = wx.getSystemInfoSync()
    const rpx = systemInfo.windowWidth / 750
    const width = 650 * rpx
    const height = 360 * rpx
    const padding = 34 * rpx
    const values = series.map((item) => item.value)
    const max = Math.max.apply(null, values)
    const min = Math.min.apply(null, values)
    const range = max - min || 1
    const context = wx.createCanvasContext(canvasId, this)
    const lineColor = isUp ? "#d94141" : "#16845b"

    context.clearRect(0, 0, width, height)
    context.setFillStyle("#ffffff")
    context.fillRect(0, 0, width, height)
    context.setStrokeStyle("#e5ebf0")
    context.setLineWidth(1)

    for (let index = 0; index < 4; index += 1) {
      const y = padding + ((height - padding * 2) / 3) * index
      context.beginPath()
      context.moveTo(padding, y)
      context.lineTo(width - padding, y)
      context.stroke()
    }

    context.setStrokeStyle(lineColor)
    context.setLineWidth(2)
    context.beginPath()
    series.forEach((item, index) => {
      const x = padding + ((width - padding * 2) / (series.length - 1)) * index
      const y = height - padding - ((item.value - min) / range) * (height - padding * 2)
      if (index === 0) {
        context.moveTo(x, y)
      } else {
        context.lineTo(x, y)
      }
    })
    context.stroke()
    context.draw()
  },

  handleMonitorBlur(event) {
    market.updateAlert(this.data.code, event.currentTarget.dataset.field, event.detail.value)
    this.loadDetail()
  },

  handleOpenStock(event) {
    wx.redirectTo({
      url: `/pages/stock-detail/stock-detail?code=${event.currentTarget.dataset.code}`
    })
  }
})
