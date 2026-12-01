# my-hub

只给自己用的个人管理 PWA：记账 💰、Todo ✅，之后可以继续加模块。

- React + Vite + TypeScript
- Firebase Auth（只用 Google 登录）+ Firestore（离线持久化）
- 部署到 GitHub Pages（GitHub Actions 自动部署）
- 手机优先（底部导航），电脑上是侧边栏；支持深色模式；可安装到主屏幕

> 给开发者 / AI session：先读 [`CLAUDE.md`](CLAUDE.md)，新增模块看 [`docs/ADDING-A-MODULE.md`](docs/ADDING-A-MODULE.md)。

---

## 一次性设置（照顺序做）

### 1. 建立 Firebase 项目

1. 到 [Firebase 控制台](https://console.firebase.google.com/) 新建项目（Google Analytics 可以不开）。
2. **Authentication** → 开始使用 → 登录方式 → 启用 **Google**。
3. **Authentication → 设置 → 已获授权的网域**：加入 `wuongzize.github.io`（`localhost` 默认已有）。
4. **Firestore Database** → 建立数据库 → 选离你近的位置（例如 `asia-southeast1` 新加坡）→ 用「正式环境模式」。
5. **项目设置 → 一般 → 你的应用** → 新增 Web 应用（`</>` 图标）→ 复制 `firebaseConfig` 里的六个值。

### 2. 把 Firebase 配置填进 GitHub Secrets

repo → **Settings → Secrets and variables → Actions → New repository secret**，逐个新增：

| Secret 名称 | 对应 firebaseConfig |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

> Firebase 的 web 配置本来就会出现在前端代码里，不算机密；真正保护数据的是下面的安全规则。放在 Secrets 只是为了不写死在 repo 里。

### 3. 启用 GitHub Pages

1. repo → **Settings → Pages** → **Build and deployment → Source** 选 **GitHub Actions**。
2. 到 **Actions** 分页 → 「Deploy to GitHub Pages」→ **Run workflow**（之后每次 push 到 `main` 都会自动部署）。
3. 完成后网址是 **https://wuongzize.github.io/my-hub/**。

> 免费帐号的 GitHub Pages 只支持 public repo。

### 4. 部署 Firestore 安全规则

规则在 [`firestore.rules`](firestore.rules)：所有数据都放在 `users/{uid}/` 底下，只有本人能读写，其它路径一律拒绝。

```bash
npm install
npx firebase login                         # 第一次需要登录
npx firebase use --add                     # 选你的 Firebase 项目，alias 打 prod
npm run deploy:rules                       # = firebase deploy --only firestore:rules,firestore:indexes
```

也可以直接把 `firestore.rules` 的内容贴到 Firebase 控制台 → Firestore → 规则 → 发布。

想再锁紧到「只有我的 Google 帐号能用」：在规则的 `isOwner` 里加上 `&& request.auth.token.email == '你的邮箱'`。

### 5. 安装到手机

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

# B. 连真实 Firebase
cp .env.example .env.local # 填入 firebaseConfig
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
