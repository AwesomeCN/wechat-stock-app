function formatChange(value) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`
}

function getTrendTone(change) {
  if (change >= 3) {
    return "强势放量观察"
  }
  if (change >= 0) {
    return "偏强震荡观察"
  }
  if (change > -3) {
    return "弱势修复观察"
  }
  return "风险释放观察"
}

function buildStockAnalysis(stock) {
  const changeText = formatChange(stock.change)
  const alertText = stock.alertType ? "当前已经触发你设置的监控条件，需要优先复核。" : "当前未触发监控条件，可继续按阈值观察。"
  const upperText = stock.upper ? `上破 ${stock.upper}` : "暂未设置上破价"
  const lowerText = stock.lower ? `下破 ${stock.lower}` : "暂未设置下破价"

  return {
    title: `${stock.name} AI 观察`,
    subtitle: `${stock.market}${stock.code} · ${stock.industry || "行业待同步"}`,
    badge: getTrendTone(stock.change),
    summary: `${stock.name} 当前价格 ${stock.priceText || stock.price}，涨跌幅 ${changeText}。从实时行情结构看，短线重点不是判断方向，而是观察价格是否围绕关键阈值持续运行。`,
    points: [
      {
        label: "行情状态",
        value: `价格 ${stock.priceText || stock.price}，涨跌幅 ${changeText}，当前表现${stock.change >= 0 ? "强于" : "弱于"}自选观察基准。`
      },
      {
        label: "行业背景",
        value: `${stock.industry || "行业标签待同步"}板块需要结合当日板块强弱、成交活跃度和龙头股表现一起看。`
      },
      {
        label: "监控条件",
        value: `${upperText}，${lowerText}。${alertText}`
      },
      {
        label: "风险提示",
        value: "AI 分析仅用于整理信息和观察线索，不构成买卖建议；个股波动、公告、业绩和市场情绪都可能快速改变结论。"
      }
    ],
    actions: [
      "观察是否继续强于所属行业",
      "关注价格接近监控阈值时的成交变化",
      "二级详情页查看实时分时走势"
    ],
    sourceText: "基于小程序行情数据生成，待接入真实 AI 服务"
  }
}

function buildDailyOpportunities(dashboard) {
  const risingSectors = dashboard.sectors.rising.slice(0, 3)
  const fallingSectors = dashboard.sectors.falling.slice(0, 2)
  const avgIndexChange = dashboard.indexes.length
    ? dashboard.indexes.reduce((sum, item) => sum + item.change, 0) / dashboard.indexes.length
    : 0
  const stockPool = risingSectors.flatMap((sector) => sector.leaders.map((stock) => ({
    ...stock,
    sectorName: sector.name
  })))

  const sectorPicks = risingSectors.map((sector) => ({
    name: sector.name,
    changeText: formatChange(sector.change),
    reason: `板块涨幅居前，内部领涨个股更容易形成市场关注度，适合加入今日观察池。`,
    stocks: sector.leaders.slice(0, 3).map((stock) => ({
      ...stock,
      changeText: formatChange(stock.change),
      priceText: typeof stock.price === "number" ? stock.price.toFixed(2) : stock.price
    }))
  }))

  const stockPicks = stockPool.slice(0, 5).map((stock) => ({
    ...stock,
    changeText: formatChange(stock.change),
    priceText: typeof stock.price === "number" ? stock.price.toFixed(2) : stock.price,
    reason: `${stock.sectorName}板块内相对活跃，适合结合分时强弱和板块持续性继续观察。`
  }))

  return {
    dateText: dashboard.updatedText,
    sourceText: dashboard.source === "real" ? "真实行情 + AI 占位分析" : "备用行情 + AI 占位分析",
    marketBrief: `今日大盘平均涨跌约 ${formatChange(avgIndexChange)}，机会页优先从强势行业和板块内活跃个股中筛选观察线索。`,
    newsItems: [
      "前沿资讯源尚未接入，当前先展示基于实时行情的机会观察形态。",
      "后续可接入财经新闻、公告、研报摘要和产业链资讯，再由 AI 统一归纳。",
      "机会推荐会保留风险提示，避免直接给出买卖指令。"
    ],
    sectorPicks,
    stockPicks,
    riskItems: fallingSectors.map((sector) => `${sector.name} ${formatChange(sector.change)}，短线需留意弱势板块扩散影响。`)
  }
}

module.exports = {
  buildDailyOpportunities,
  buildStockAnalysis
}
