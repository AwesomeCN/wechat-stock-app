Component({
  data: {
    selected: 0,
    list: [
      {
        icon: "board",
        pagePath: "/pages/index/index",
        text: "看板"
      },
      {
        icon: "ai",
        pagePath: "/pages/ai-analysis/ai-analysis",
        text: "AI分析"
      },
      {
        icon: "spark",
        pagePath: "/pages/daily-opportunities/daily-opportunities",
        text: "机会"
      }
    ]
  },

  methods: {
    switchTab(event) {
      const { index, path } = event.currentTarget.dataset
      this.setData({ selected: Number(index) })
      wx.switchTab({ url: path })
    }
  }
})
