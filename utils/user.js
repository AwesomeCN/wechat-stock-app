const USER_KEY = "daily-stock-monitor-user"
const TEMPLATE_KEY = "daily-stock-monitor-template-id"

function callCloudFunction(name, data = {}) {
  return new Promise((resolve, reject) => {
    if (!wx.cloud || !wx.cloud.callFunction) {
      reject(new Error("cloud unavailable"))
      return
    }

    wx.cloud.callFunction({
      name,
      data,
      success: resolve,
      fail: reject
    })
  })
}

function readUser() {
  try {
    return wx.getStorageSync(USER_KEY) || null
  } catch (error) {
    return null
  }
}

function saveUser(user) {
  wx.setStorageSync(USER_KEY, user)
  return user
}

function buildLocalUser() {
  const now = Date.now()
  return {
    isCloud: false,
    openid: `local-${now}`,
    updatedAt: now
  }
}

async function ensureLogin() {
  const cached = readUser()
  if (cached && cached.openid) {
    return cached
  }

  try {
    const response = await callCloudFunction("login")
    const result = response.result || {}
    if (result.openid) {
      return saveUser({
        isCloud: true,
        openid: result.openid,
        updatedAt: Date.now()
      })
    }
  } catch (error) {
    // 云环境未配置时使用本地身份，保持开发阶段可用。
  }

  return saveUser(buildLocalUser())
}

function getTemplateId() {
  try {
    return wx.getStorageSync(TEMPLATE_KEY) || ""
  } catch (error) {
    return ""
  }
}

function setTemplateId(templateId) {
  wx.setStorageSync(TEMPLATE_KEY, templateId)
}

function requestSubscribeMessage(templateId) {
  return new Promise((resolve) => {
    if (!templateId || !wx.requestSubscribeMessage) {
      resolve({ enabled: false, reason: "missing-template" })
      return
    }

    wx.requestSubscribeMessage({
      tmplIds: [templateId],
      success(result) {
        resolve({
          enabled: result[templateId] === "accept",
          result
        })
      },
      fail(error) {
        resolve({ enabled: false, error })
      }
    })
  })
}

async function saveWatchlistState(state) {
  const user = await ensureLogin()
  if (!user.isCloud) {
    return { mode: "local", user }
  }

  try {
    await callCloudFunction("saveWatchlist", { state })
    return { mode: "cloud", user }
  } catch (error) {
    return { mode: "local", user, error }
  }
}

async function enableAlertSubscribe() {
  const user = await ensureLogin()
  const templateId = getTemplateId()
  const subscribe = await requestSubscribeMessage(templateId)
  return {
    subscribe,
    templateId,
    user
  }
}

module.exports = {
  enableAlertSubscribe,
  ensureLogin,
  getTemplateId,
  readUser,
  saveWatchlistState,
  setTemplateId
}
