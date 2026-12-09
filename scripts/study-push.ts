/**
 * 每天 18:30（Asia/Singapore）发送学习进度提醒。由 .github/workflows/study-push.yml 执行：
 *   TZ=Asia/Singapore npx tsx scripts/study-push.ts
 *
 * 环境变量：
 *   FIREBASE_SERVICE_ACCOUNT  服务账号 JSON（GitHub secret）。没设就跳过（不算失败）
 *   SEND_AT=18:30             早到就等到这个时间再发（GitHub 定时任务常常会晚几分钟，所以提早启动）
 *   FORCE=true                今天已发过也再发（手动测试用）
 *   DRY_RUN=true              只打印，不发送、不写入
 *   FIRESTORE_EMULATOR_HOST   连本地模拟器（自动 DRY_RUN）
 */
import { cert, initializeApp, type ServiceAccount } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging, type TokenMessage } from 'firebase-admin/messaging'
import { todayStr } from '../src/core/dates'
import { activePlan, reminderMessage } from '../src/modules/study/plan'
import { COLLECTIONS, migrateDoc, type PushDevice, type StudyPlan } from '../src/schema'

const TOPIC = 'study-daily'
const APP_URL = process.env.APP_URL || 'https://wuongzize.github.io/my-hub/#/study'
const SEND_AT = process.env.SEND_AT || ''
const FORCE = process.env.FORCE === 'true'
const EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST)
const DRY = process.env.DRY_RUN === 'true' || EMULATOR

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** 早到就等到 SEND_AT（最多等 60 分钟） */
function sendTime(): Date | null {
  if (!/^\d{2}:\d{2}$/.test(SEND_AT)) return null
  const [h, m] = SEND_AT.split(':').map(Number)
  const target = new Date()
  target.setHours(h, m, 0, 0)
  return target
}

async function waitUntilSendTime() {
  const target = sendTime()
  if (!target) return
  const ms = target.getTime() - Date.now()
  if (ms > 0 && ms <= 60 * 60 * 1000) {
    console.log(`等到 ${SEND_AT} 再发（${Math.round(ms / 1000)} 秒）`)
    await sleep(ms)
  }
}

function init() {
  if (EMULATOR) return initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-my-hub' })
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim()
  if (!raw) return null
  return initializeApp({ credential: cert(JSON.parse(raw) as ServiceAccount) })
}

async function main() {
  if (process.env.TZ !== 'Asia/Singapore') console.warn(`⚠️ TZ=${process.env.TZ ?? '(未设)'}，日期按这个时区算`)
  const app = init()
  if (!app) {
    console.log('::notice::还没设置 FIREBASE_SERVICE_ACCOUNT secret，跳过推送（设置方法见 docs/PUSH.md）')
    return
  }
  const db = getFirestore(app)
  const messaging = getMessaging(app)

  // GitHub 定时任务偶尔会晚好几个小时：超过发送时间 3 小时（或早于 1 小时）就不发，免得半夜/清晨吵人
  const target = sendTime()
  if (target && !FORCE) {
    const diff = Date.now() - target.getTime()
    if (diff > 3 * 3600 * 1000 || diff < -3600 * 1000) {
      console.log(`::notice::现在 ${new Date().toTimeString().slice(0, 5)}，离 ${SEND_AT} 太远（GitHub 定时任务延迟），这次不发`)
      return
    }
  }
  await waitUntilSendTime()
  const today = todayStr()
  let sent = 0
  let failed = 0

  for (const userRef of await db.collection('users').listDocuments()) {
    const uid = userRef.id
    const devSnap = await userRef.collection(COLLECTIONS.corePushDevices).where('topics', 'array-contains', TOPIC).get()
    if (devSnap.empty) continue
    const devices = devSnap.docs.map((d) => ({ ...(migrateDoc(COLLECTIONS.corePushDevices, d.data()) as Omit<PushDevice, 'id'>), id: d.id }))
    const planSnap = await userRef.collection(COLLECTIONS.studyPlans).get()
    const plan = activePlan(planSnap.docs.map((d) => ({ ...(migrateDoc(COLLECTIONS.studyPlans, d.data()) as Omit<StudyPlan, 'id'>), id: d.id })))
    if (!plan) {
      console.log(`${uid}: 没有课程计划，跳过`)
      continue
    }
    const msg = reminderMessage(plan, today)
    console.log(`${uid}: 「${msg.title}」 ${msg.body.replace('\n', ' / ')}`)

    // 避免定时任务重复发：今天在发送时间（前 30 分钟起）之后已发过就跳过；白天手动测试发的不算
    const since = (sendTime()?.getTime() ?? 0) - 30 * 60 * 1000
    const targets = devices.filter((d) => FORCE || !(d.lastSentDate === today && (d.lastSentAt ?? 0) >= since))
    if (targets.length < devices.length) console.log(`  ${devices.length - targets.length} 台设备今天已发过，跳过`)
    if (!targets.length) continue
    if (DRY) {
      console.log(`  [DRY_RUN] 会发给 ${targets.map((d) => d.label).join('、')}`)
      continue
    }

    const messages: TokenMessage[] = targets.map((d) => ({
      token: d.token,
      data: { title: msg.title, body: msg.body, url: APP_URL, tag: TOPIC },
      webpush: { headers: { Urgency: 'high', TTL: String(6 * 3600) } },
    }))
    const res = await messaging.sendEach(messages)
    await Promise.all(
      res.responses.map(async (r, i) => {
        const dev = targets[i]
        const ref = userRef.collection(COLLECTIONS.corePushDevices).doc(dev.id)
        if (r.success) {
          sent++
          console.log(`  ✓ ${dev.label}`)
          await ref.update({ lastSentAt: Date.now(), lastSentDate: today })
        } else {
          failed++
          const code = r.error?.code ?? ''
          console.log(`  ✗ ${dev.label}: ${code} ${r.error?.message ?? ''}`)
          // token 失效（取消订阅 / 清除浏览器数据）→ 删掉这台设备的登记
          if (code === 'messaging/registration-token-not-registered') await ref.delete()
        }
      }),
    )
  }

  console.log(`完成：成功 ${sent}，失败 ${failed}`)
  if (failed && !sent) process.exitCode = 1
}

main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
