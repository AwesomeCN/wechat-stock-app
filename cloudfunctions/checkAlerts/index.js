const cloud = require("wx-server-sdk")

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async () => {
  const now = Date.now()

  // TODO: 接入服务端行情请求、遍历 user_watchlists、写入 alert_records，并调用订阅消息发送接口。
  // 这里先保留定时任务入口，等 AppID、云环境、订阅消息模板 ID 确认后补全推送逻辑。
  await db.collection("alert_job_runs").add({
    data: {
      status: "placeholder",
      updatedAt: now
    }
  })

  return {
    ok: true,
    message: "alert checker placeholder",
    updatedAt: now
  }
}
