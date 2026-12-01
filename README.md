# my-hub

只给自己用的个人管理 PWA：记账 💰、Todo ✅，之后可以继续加模块。

- React + Vite + TypeScript
- Firebase Auth（只用 Google 登录）+ Firestore（离线持久化）
- 部署到 GitHub Pages（GitHub Actions 自动部署）
- 手机优先（底部导航），电脑上是侧边栏；支持深色模式；可安装到主屏幕

> 给开发者 / AI session：先读 [`CLAUDE.md`](CLAUDE.md)，新增模块看 [`docs/ADDING-A-MODULE.md`](docs/ADDING-A-MODULE.md)。

---

## 一次性设置（照顺序做）

### 1. Firebase 项目（已完成）

Firebase 项目 **my-hub-3412e** 已经建好（Spark 免费方案，Firestore 位置 `asia-southeast1` 新加坡）：
- Authentication：已启用 Google 登录；已获授权的网域已加入 `wuongzize.github.io`
- Firestore：已建立（正式环境模式），并已发布 [`firestore.rules`](firestore.rules)
- Web 应用配置放在 [`.env.production`](.env.production)。Firebase 的 web 配置本来就会出现在前端代码里，不算机密；真正保护数据的是安全规则

控制台：https://console.firebase.google.com/project/my-hub-3412e

> 要换成另一个 Firebase 项目：改 `.env.production` 和 `.firebaserc` 里的 `prod`，再照下面第 3 步部署规则。

### 2. 启用 GitHub Pages

1. repo → **Settings → Pages** → **Build and deployment → Source** 选 **GitHub Actions**。
2. 到 **Actions** 分页 → 「Deploy to GitHub Pages」→ **Run workflow**（之后每次 push 到 `main` 都会自动部署）。
3. 完成后网址是 **https://wuongzize.github.io/my-hub/**。

> 免费帐号的 GitHub Pages 只支持 public repo。

### 3. 修改安全规则后重新部署

规则在 [`firestore.rules`](firestore.rules)：所有数据都放在 `users/{uid}/` 底下，只有本人能读写，其它路径一律拒绝。改了之后：

```bash
npm install
npx firebase login         # 第一次需要登录
npm run deploy:rules       # = firebase deploy --project prod --only firestore:rules,firestore:indexes
```

也可以直接把 `firestore.rules` 的内容贴到 Firebase 控制台 → Firestore → 规则 → 发布。

想再锁紧到「只有我的 Google 帐号能用」：在规则的 `isOwner` 里加上 `&& request.auth.token.email == '你的邮箱'`。

### 4. 安装到手机

用手机浏览器打开网址 → 登录 →
- Android Chrome：菜单 →「安装应用 / 加到主屏幕」
- iPhone Safari：分享 →「加入主画面」

---

## 本地开发

```bash
npm install

# A. 用本地模拟器（不需要真实配置，不会碰到真实数据）
npm run emulators          # 终端 1：启动 Auth + Firestore 模拟器（需要 Java 11+）
npm run dev:emu            # 终端 2：打开 http://localhost:5173 ，点「模拟器测试登录」

# B. 本地连真实 Firebase（dev 模式不读 .env.production，所以复制一份）
cp .env.production .env.local
npm run dev
```

## 测试

```bash
npm test               # 单元 / 组件测试（Vitest）
npm run test:rules     # Firestore 安全规则测试（自动启动模拟器）
npm run test:e2e       # 浏览器端到端测试（Playwright + 模拟器），跑记账、Todo、备份、布局主要流程
npm run typecheck
npm run lint
```

CI（`.github/workflows/ci.yml`）在每个 PR 和 push 到 main 时都会跑以上全部。

## 功能

- **首页**：今天的 Todo、本月支出（含预算进度）、各模块摘要卡片
- **记账**：金额 → 类别 → 保存，3 秒内记完一笔；RM；收入/支出；自定义类别；本月总额、类别饼图、6 个月趋势、每日累计对比上月、各类别对比上月；每月总预算 + 各类别预算，接近/超支提醒；搜索、编辑、删除；导出 CSV
- **Todo**：截止日期+时间、优先级、项目分组（学业、LI、游戏、学习计划，可自订）、子任务、重复任务（每天/每周/每月/自定义）、提醒时间字段（推送之后再做）；视图：今天、即将到期、按项目、已完成
- **设置**：深色模式、全局备份（所有模块数据导出 JSON / 导入恢复）、登出
