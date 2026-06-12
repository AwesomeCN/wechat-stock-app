App({
  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({
        traceUser: true
      })
    }
  },

  globalData: {
    appName: "每日股票监控",
    cloudEnabled: true
  }
})
