const cloud = require("wx-server-sdk")

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event) => {
  const context = cloud.getWXContext()
  const openid = context.OPENID
  const state = event.state || { watchlist: [] }
  const now = Date.now()

  const updateResult = await db.collection("user_watchlists").where({ openid }).update({
    data: {
      state,
      updatedAt: now
    }
  })

  if (!updateResult.stats.updated) {
    await db.collection("user_watchlists").add({
      data: {
        openid,
        state,
        createdAt: now,
        updatedAt: now
      }
    })
  }

  return {
    ok: true,
    openid,
    updatedAt: now
  }
}
