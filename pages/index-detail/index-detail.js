const market = require("../../utils/market")

Page({
  data: {
    code: "000001.SH",
    detail: {
      breadth: {},
      relatedSectors: []
    }
  },

  onLoad(options) {
    this.setData({ code: options.code || "000001.SH" })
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
    const detail = this.decorateDetail(await market.getIndexDetailAsync(this.data.code))
    wx.setNavigationBarTitle({ title: detail.name })
    this.setData({ detail }, () => this.drawChart())
  },

  decorateDetail(detail) {
    return {
      ...detail,
      amplitudeText: `${detail.amplitude.toFixed(2)}%`,
      changeClass: detail.change >= 0 ? "up" : "down",
      changePointText: `${detail.changePoint >= 0 ? "+" : ""}${detail.changePoint.toFixed(2)}`,
      changeText: `${detail.change >= 0 ? "+" : ""}${detail.change.toFixed(2)}%`,
      highText: detail.high.toFixed(2),
      lowText: detail.low.toFixed(2),
      pointText: detail.point.toFixed(2),
      previousCloseText: detail.previousClose.toFixed(2),
      relatedSectors: detail.relatedSectors.map((item) => ({
        ...item,
        changeText: `${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%`
      }))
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
    const context = wx.createCanvasContext("trendChart", this)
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

    const last = series[series.length - 1]
    const lastX = width - padding
    const lastY = height - padding - ((last.value - min) / range) * (height - padding * 2)
    context.setFillStyle(lineColor)
    context.beginPath()
    context.arc(lastX, lastY, 4 * rpx, 0, Math.PI * 2)
    context.fill()

    context.setFillStyle("#667483")
    context.setFontSize(20 * rpx)
    context.fillText(max.toFixed(2), padding, 24 * rpx)
    context.fillText(min.toFixed(2), padding, height - 10 * rpx)
    context.draw()
  }
})
