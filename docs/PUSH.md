# 推送通知（每天 18:30 学习提醒）

网站是静态的（GitHub Pages），Firebase 是免费的 Spark 方案（没有 Cloud Functions），所以定时推送这样做：

```
GitHub Actions 定时任务（.github/workflows/study-push.yml，每天 18:05 SGT 启动，等到 18:30）
  └─ scripts/study-push.ts（firebase-admin，用服务账号）
       ├─ 读 users/{uid}/core_push_devices（打开了提醒的设备 token）
       ├─ 读 users/{uid}/study_plans，算「本周 X/4 课、是否落后、下一课」（src/modules/study/plan.ts）
       └─ 经 Firebase Cloud Messaging（免费）发给每台设备 → service worker（public/push-sw.js）显示通知
```

全部免费：公开仓库的 Actions 不限分钟；FCM 免费；Firestore 每天只读几份文档。

## 一次性设置（拥有者要做）

1. **产生服务账号私钥**：Firebase 控制台 → ⚙️ 项目设置 → 「服务账号」→「生成新的私钥」→ 下载一个 JSON 文件。
   这个文件是机密（有整个项目的管理权限），不要提交到仓库、不要传给别人。
2. **存成 GitHub secret**：github.com/wuongzize/my-hub → Settings → Secrets and variables → Actions → New repository secret
   - Name：`FIREBASE_SERVICE_ACCOUNT`
   - Secret：把 JSON 文件的**全部内容**贴上
   之后可以删掉电脑上下载的 JSON。
3. **在手机上打开提醒**：my-hub → 学习 → 课程进度 → 「每天 18:30 提醒」打勾，允许通知。
   - iPhone（iOS 16.4+）：要先在 Safari 按「分享 → 添加到主屏幕」，再从主屏幕的 my-hub 打开才能开启
   - 每台想收通知的设备各自打勾一次
4. **测试**：GitHub → Actions → 「学习提醒推送」→ Run workflow，几分钟内手机应收到通知。

## 须知

- GitHub 定时任务可能晚几分钟；脚本 18:05 启动、等到 18:30 才发，所以通常准时。同一台设备一天只发一次（`lastSentDate`）。
- 仓库 60 天没有任何提交时，GitHub 会自动停用定时任务（会发 email），到 Actions 页面按「Enable workflow」即可。
- 没设 secret 时 workflow 会显示提示并跳过，不会失败。
- 若 Actions 日志出现 `messaging/...` 权限错误：Google Cloud 控制台确认「Firebase Cloud Messaging API (V1)」已启用。
- token 失效（清除浏览器数据、取消通知）会被自动删掉；重新打勾即可。
- 本地测试：`firebase emulators:exec --only firestore "TZ=Asia/Singapore npx tsx scripts/study-push.ts"`（连模拟器时只打印，不发送）。
