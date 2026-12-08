# CLAUDE.md — my-hub

只给一个人（拥有者）用的个人管理 PWA。React 19 + Vite + TypeScript，Firebase Auth（只有 Google 登录）+ Firestore（离线持久化），部署在 GitHub Pages。UI 文字用简体中文，货币 RM，用户时区 Asia/Singapore（UTC+8）。

## 新增功能前必读 ⚠️

1. **新模块照 [`docs/ADDING-A-MODULE.md`](docs/ADDING-A-MODULE.md) 做**。只需在 `src/modules/<id>/` 写代码，再改 `src/modules/registry.ts` 和 `src/schema/` 的登记。不要为了某个模块去改 `AppShell`、`App.tsx`、`Home.tsx`。
2. **所有 Firestore 数据结构放在 `src/schema/`**，每个文档都有 `schemaVersion`。改了结构 → 该集合版本 +1 → 在 `src/schema/migrations.ts` 写 `vN → vN+1` 迁移函数 → 加测试。迁移在读取（转换器）和导入备份时自动执行；旧版本 app 读到新版本文档会报错，不会乱写。
3. **读写只能经过 `src/core/db.ts`**（`useCollection` / `useDocument` / `createDoc` / `patchDoc` / `putDoc` / `removeDoc`），它保证路径在 `users/{uid}/`、自动加 `schemaVersion/createdAt/updatedAt`、读取时自动迁移。
4. **写入不要 `await`**：离线时 Firestore 写入的 Promise 要等联网才 resolve，但本地缓存与 UI 会立刻更新。`db.ts` 的写入函数已经「fire-and-forget + 失败弹 toast」。
5. **默认数据（类别、项目）用固定 id 建立**，而且只在「服务器确认集合为空」（`!fromCache`）时才建立，避免离线/多设备重复。
6. **日期/时间/金额约定**（不要破坏，否则备份、比较、排序都会出错）：
   - 时刻：epoch 毫秒 `number`（不要用 Firestore `Timestamp`，JSON 备份才能原样还原）
   - 日期：本地 `'YYYY-MM-DD'` 字符串；月份 `'YYYY-MM'`；时间 `'HH:mm'`。用 `src/core/dates.ts`，**不要用 `toISOString()` 取日期**（那是 UTC，早上 8 点前会差一天）
   - 金额：整数「分」(`amountCents`)，显示用 `formatRM`，解析用 `parseAmount`
   - 不要存 `undefined`（已开 `ignoreUndefinedProperties`，但请用 `null` 表示「没有」）
7. **路由用 HashRouter**（GitHub Pages 没有服务端路由）。模块内链接写绝对路径（`/finance/stats`），因为模块挂在 splat 路由 `/<id>/*` 下，相对路径会解析错。
8. 新的 Firestore 集合要列进模块定义的 `collections`，才会进**全局备份**。
9. 安全规则：`users/{uid}/**` 只有本人可读写、写入必须带整数 `schemaVersion`。新模块通常**不用改规则**；若改了，`tests/rules/` 要加测试。
10. 提交前跑：`npm run typecheck && npm run lint && npm test && npm run test:rules && npm run test:e2e`。

## 架构

```
src/
  main.tsx              # 入口：套用主题、注册 service worker
  App.tsx               # AuthProvider + HashRouter；未登录→Login，已登录→AppShell + 路由（由 registry 生成）
  index.css             # 全局样式 + CSS 变量（深色模式切换 <html data-theme>）；共用 class：card/btn/chip/list/tabs/modal…
  core/
    firebase.ts         # initializeApp、Auth、Firestore（persistentLocalCache 多分页）、模拟器连接
    auth.tsx            # AuthProvider / useAuth / useUid / signInWithGoogle（popup，失败改 redirect）/ 模拟器测试登录
    db.ts               # 数据访问层（见上）
    modules.ts          # HubModule 接口
    backup.ts           # 全局备份：导出 / 解析校验（含迁移）/ 导入（合并、同 id 覆盖）
    dates.ts money.ts csv.ts theme.ts toast.tsx id.ts
  schema/               # ★ 所有 Firestore 类型、集合名、版本、迁移
    common.ts           # BaseDoc { id, schemaVersion, createdAt, updatedAt }、NewDoc<T>
    collections.ts      # COLLECTIONS（集合名唯一来源）
    migrations.ts       # SCHEMAS（每个集合的当前版本与迁移函数）、migrateDoc
    settings.ts finance.ts todo.ts
  layout/AppShell.tsx   # 手机底部导航 / ≥900px 侧边栏（纯 CSS）、离线提示条
  components/ui.tsx     # PageHeader、Card、Tabs、Modal、ProgressBar、Empty（空状态文字）
  components/Logo.tsx   # app 标志（与 public/favicon.svg 同图形）；icons.tsx 手绘线条图标
  pages/                # Home（dashboard，渲染各模块卡片）、Settings（主题、备份、登出）、Login
  modules/
    registry.ts         # ★ 模块注册表
    finance/            # 记账
    todo/               # Todo
tests/
  rules/                # 安全规则测试（模拟器）
  e2e/                  # Playwright 端到端测试（模拟器）
firestore.rules  firestore.indexes.json  firebase.json
.github/workflows/      # ci.yml（全部测试）、deploy.yml（push main → GitHub Pages）
```

模块定义（`src/core/modules.ts`）：`{ id, title, icon, NavIcon?, path, navOrder, Page (lazy), dashboardCards?, collections }`。

## 模块一览

| id | 名称 | 路由 | 集合 | navOrder |
| --- | --- | --- | --- | --- |
| `todo` | Todo | `/todo`（今天、`/upcoming`、`/projects`、`/done`） | `todo_tasks`, `todo_projects` | 10 |
| `study` | 学习 | `/study`（课程进度：每周目标、课程清单、18:30 推送）、`/study/github`（GitHub 提交热力图、连续天数） | `study_plans`, `study_settings` | 15 |
| `finance` | 记账 | `/finance`（记一笔、`/records`、`/stats`、`/budget`、`/categories`） | `finance_transactions`, `finance_categories`, `finance_budgets` | 20 |
| `assets` | 资产 | `/assets` | `assets_accounts`, `assets_snapshots`, `assets_settings` | 30 |

核心集合：`core_settings`（预留；主题目前存在 localStorage，每台设备各自设定）、`core_push_devices`（推送 token，不进备份，见 `src/core/push.ts`、[`docs/PUSH.md`](docs/PUSH.md)）。

## 数据结构摘要（完整定义见 `src/schema/`）

全部在 `users/{uid}/<集合>/{docId}`，每个文档都有 `schemaVersion, createdAt, updatedAt`（`id` 不存进文档，读取时由文档 id 填入）。

- `finance_transactions`：`type: 'expense'|'income'`, `amountCents`（正整数）, `categoryId`, `date 'YYYY-MM-DD'`, `note`, `accountId|null`（v2：连动 `assets_accounts`。新增/编辑/删除记录时用 `incrementDoc` 调整该账户 `balanceCents`，见 `finance/logic.ts: balanceDeltas`；只连动 RM 账户；负债账户支出 → 欠款增加。上次用的账户记在本机 localStorage）
- `finance_categories`：`name, type, icon, color, order, archived`（v2：`icon` 是线条图标 key，见 `finance/categoryIcons.tsx`；不认识的值当 emoji 文字显示）。默认类别 id：`exp-*`、`inc-*`。删除 = `archived: true`
- `finance_budgets/default`：`monthlyCents | null`, `byCategory: { [categoryId]: cents }`, `warnRatio`（默认 0.8）。每月重复使用
- `todo_tasks`：`title, notes, projectId|null, priority 1..4（1 最高）, dueDate|null, dueTime 'HH:mm'|null, subtasks[{id,title,done}], recurrence|null, seriesId|null, reminders[], completed, completedAt|null`
  - `recurrence`：`{ freq: daily|weekly|monthly|custom, interval, unit: day|week|month, byWeekday?: 0..6[] }`
  - 完成重复任务 → 当前任务标记完成，并新建下一次（`seriesId` 相同，子任务重置）；下一次日期从原截止日往后推到 ≥ 今天（`todo/logic.ts: nextDueDate`）
  - `reminders`：`{ kind: 'relative', minutesBefore }` 或 `{ kind: 'absolute', at }`，都有 `notifiedAt`。**推送尚未实作**；之后做推送时用 `reminderFireTime()` 算触发时间，发送后写 `notifiedAt`
  - 查询：未完成 `where('completed','==',false)`；已完成 `where('completedAt','>',0) orderBy('completedAt','desc')`（都是单字段索引）
- `assets_accounts`：`name, kind: bank|cash|stock|fund|ewallet|other|debt, currency: MYR|USD, balanceCents`（原币、负债也存正数）`, balanceAt, note, order, archived`。只记「现在有多少」，不记交易；股票户口填券商 app 的总值
- `assets_snapshots/{YYYY-MM}`：`month, totalMyrCents, usdMyrE4, lines{accountId: {name,kind,currency,balanceCents,myrCents}}`。余额或汇率变动时自动覆盖当月快照（画每月趋势）
- `assets_settings/default`：`usdMyrE4`（1 USD = ? RM ×10000）`, fxMode: auto|manual, fxAt`。自动模式每 6 小时从 frankfurter.app（备用 open.er-api.com）抓一次
- `study_settings/default`：`githubLogin`（默认 wuongzize）`, weeklyGoalDays`（默认 5）。提交数据**不存 Firestore**：每 30 分钟从 GitHub 抓一次、缓存在 localStorage。来源：贡献图 `github-contributions-api.jogruber.de`（第三方，同个人主页绿格子，含已公开的私有贡献数）+ GitHub 提交搜索 API（最近提交，只有公开仓库；贡献图失败时用它算热力图）
- `study_plans/{id}`：`name, weeklyGoal`（每周一到周日完成几课，默认 4）`, lessons[{code, title, doneDate|null, doneAt|null}], order, archived`。默认计划 id `linux`（L1–L12）。进度规则在 `study/plan.ts`：目标 4 时应完成 周一二 1、周三四 2、周五六 3、周日 4（其它目标按比例进位）
- `core_push_devices/{deviceId}`：`token`（FCM）`, topics: ['study-daily'], label, lastSentAt|null, lastSentDate|null`。deviceId 存本机 localStorage
- **推送**：Spark 方案没有 Cloud Functions → GitHub Action `study-push.yml` 每天 18:05 SGT 启动、等到 18:30 跑 `scripts/study-push.ts`（firebase-admin，secret `FIREBASE_SERVICE_ACCOUNT`）经 FCM 发 data 消息；`public/push-sw.js`（由 workbox `importScripts` 载入）显示通知。之后 todo 提醒也可走同一条路
- `todo_projects`：`name, color, order, archived`。默认：学业 `proj-study`、LI `proj-li`、游戏 `proj-games`、学习计划 `proj-plan`

备份文件格式：`{ format: 'my-hub-backup', formatVersion: 1, exportedAt, schemaVersions, collections: { <集合>: [{ id, ...data }] } }`。

## 设计风格：暖调自然绿 · 手绘

- 颜色全用 `src/index.css` 的 CSS 变量（`--bg` 燕麦奶油色、`--primary` 苔绿、`--accent` 蜂蜜黄、`--ink` 深橄榄描边…），**不要写死颜色**，深色模式才会正确
- 手绘感：`--wobble` 不规则圆角、2px `--ink` 描边、`--pop` 错位实色阴影、虚线分隔；标题字体 `--font-hand`（ZCOOL KuaiLe），数字用 Nunito
- **不放吉祥物/插图**（拥有者试过狐狸、猫的简笔画都不喜欢）；品牌只用 `<Logo />`。空状态用 `<Empty>`（一行淡色文字）
- 导航图标是手绘线条 SVG（`src/components/icons.tsx`），模块用 `NavIcon` 提供；类别图标也是同风格线条 SVG（`finance/categoryIcons.tsx` 的 `<CategoryIcon>`，用类别色描边）；颜色（类别、项目、优先级）用大地色系，别用鲜艳色
- 新 UI 优先复用 `.card` `.btn` `.chip` `.tabs` `.list` `.stat` 等共用 class

## 命名规则

- 文件：React 组件 `PascalCase.tsx`；其它 `camelCase.ts`；测试 `*.test.ts(x)` 放在被测文件旁边
- 模块文件夹 = 模块 id；集合 = `<moduleId>_<复数名词>`；版本常数 `<MODULE>_<ENTITY>_VERSION`
- 每个模块通常有：`index.ts`（定义）、`<Name>Page.tsx`、`DashboardCard.tsx`、`hooks.ts`、`actions.ts`、`logic.ts`（纯函数）、`defaults.ts`
- 业务逻辑放 `logic.ts` 纯函数并写单元测试；组件只管画面
- UI 字串用简体中文；代码注释中英皆可（偏中文）

## 开发与测试

- `npm run emulators` + `npm run dev:emu`：本地模拟器开发（`.env.emulator`），登录页有「模拟器测试登录」
- `npm test`（Vitest，`TZ=Asia/Singapore`）、`npm run test:rules`、`npm run test:e2e`（Playwright，Pixel 7 + Desktop Chrome，跑在模拟器）
- Firebase 配置从 `VITE_FIREBASE_*` 环境变量读取：正式环境在 `.env.production`（项目 `my-hub-3412e`，不是机密），模拟器在 `.env.emulator`；未设定时显示「缺少 Firebase 配置」页
- 部署：push 到 `main` → `deploy.yml` 建置（`BASE_PATH=/my-hub/`）→ GitHub Pages。安全规则需手动 `npm run deploy:rules`（`.firebaserc` 的 `prod` alias）
