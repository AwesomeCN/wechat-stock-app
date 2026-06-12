const market = require("../../utils/market")

Page({
  data: {
    code: "CU9999.SHF",
    detail: {}
  },

  onLoad(options) {
    this.setData({ code: options.code || "CU9999.SHF" })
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
    const detail = this.decorateDetail(await market.getFutureDetailAsync(this.data.code))
    wx.setNavigationBarTitle({ title: detail.name })
    this.setData({ detail }, () => this.drawChart())
  },

  decorateDetail(detail) {
    return {
      ...detail,
      amplitudeText: `${detail.amplitude.toFixed(2)}%`,
      changeClass: detail.change >= 0 ? "up" : "down",
      changeText: `${detail.change >= 0 ? "+" : ""}${detail.change.toFixed(2)}%`,
      changeValueText: `${detail.changeValue >= 0 ? "+" : ""}${detail.changeValue}`,
      previousCloseText: `${detail.previousClose}`,
      priceText: `${detail.price}`
    }
  },

  drawChart() {
    const series = this.data.detail.series || []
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
    const context = wx.createCanvasContext("futureChart", this)
    const lineColor = this.data.detail.change >= 0 ? "#d94141" : "#16845b"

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
  }
})
