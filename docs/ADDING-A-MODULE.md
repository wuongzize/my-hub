# 新增一个模块

以新增「习惯打卡」模块（id: `habits`）为例。整个过程**只会改到两个共享文件**（`src/modules/registry.ts`、`src/schema/` 里的登记），其余都在你自己的模块文件夹里，所以多人在不同 branch 上开发时冲突很少。

## 0. 命名

| 东西 | 规则 | 例子 |
| --- | --- | --- |
| 模块 id / 文件夹 | 小写英文，单词用 `-` | `habits` → `src/modules/habits/` |
| 路由 | `/<id>` | `/habits` |
| Firestore 集合 | `<id>_<复数名词>`（id 里的 `-` 改 `_`） | `habits_entries` |
| 类型文件 | `src/schema/<id>.ts` | `src/schema/habits.ts` |
| 版本常数 | `<ID>_<实体>_VERSION` | `HABITS_ENTRY_VERSION` |

## 1. 定义数据结构 `src/schema/habits.ts`

```ts
import type { BaseDoc } from './common'

export const HABITS_ENTRY_VERSION = 1

/** users/{uid}/habits_entries/{id} */
export interface HabitEntry extends BaseDoc {
  name: string
  /** 本地日期 'YYYY-MM-DD' */
  doneDates: string[]
}
```

记得：时间用 epoch ms、日期用 `'YYYY-MM-DD'`、金额用整数分，不要存 `undefined`、不要用 Firestore `Timestamp`（见 CLAUDE.md）。

## 2. 登记集合和版本

- `src/schema/collections.ts`：在 `COLLECTIONS` 加 `habitsEntries: 'habits_entries',`
- `src/schema/migrations.ts`：在 `SCHEMAS` 加 `[COLLECTIONS.habitsEntries]: { current: HABITS_ENTRY_VERSION, migrations: {} },`
- `src/schema/index.ts`：加 `export * from './habits'`

（`SCHEMAS` 的类型要求每个集合都要登记，漏了 `tsc` 会报错。）

## 3. 写模块 `src/modules/habits/`

建议结构（照抄 `todo/` 或 `finance/`）：

```
src/modules/habits/
  index.ts          # 模块定义（必须）
  HabitsPage.tsx    # 主页面（default export，会被 lazy 载入）
  DashboardCard.tsx # 首页卡片（可选）
  hooks.ts          # useCollection 等数据订阅
  actions.ts        # createDoc / patchDoc / removeDoc 包装
  logic.ts          # 纯函数（好测试）
  logic.test.ts
```

读写一律用 `src/core/db.ts`：

```ts
// hooks.ts
import { useCollection } from '../../core/db'
import { COLLECTIONS, type HabitEntry } from '../../schema'
export const useHabits = () => useCollection<HabitEntry>(COLLECTIONS.habitsEntries)

// actions.ts
import { createDoc, patchDoc } from '../../core/db'
export const addHabit = (uid: string, name: string) =>
  createDoc<HabitEntry>(uid, COLLECTIONS.habitsEntries, { name, doneDates: [] })
```

`index.ts`：

```ts
import { lazy } from 'react'
import type { HubModule } from '../../core/modules'
import { COLLECTIONS } from '../../schema'
import { HabitsDashboardCard } from './DashboardCard'
import { FlameIcon } from './FlameIcon' // 手绘风线条图标（可选，参考 src/components/icons.tsx）

const habits: HubModule = {
  id: 'habits',
  title: '打卡',
  icon: '🔥',                         // 备用 emoji
  NavIcon: FlameIcon,                 // 导航用的线条图标（推荐）
  path: '/habits',
  navOrder: 30,                       // 导航位置（todo=10, finance=20）
  Page: lazy(() => import('./HabitsPage')),
  dashboardCards: [{ id: 'streak', order: 30, Component: HabitsDashboardCard }],
  collections: [COLLECTIONS.habitsEntries], // 会自动加入全局备份
}
export default habits
```

主页面挂在 `/habits/*`，子页面在页面内用 `<Routes>`；**链接请写绝对路径**（`/habits/stats`），不要写相对路径。

## 4. 注册 `src/modules/registry.ts`

```ts
import habits from './habits'
export const modules: HubModule[] = [
  finance,
  habits,   // ← 按字母顺序加一行
  todo,
]
```

完成！导航（手机底部 / 电脑侧边栏）、路由、首页卡片、全局备份都会自动出现。

## 5. 检查清单

- [ ] `npm run typecheck && npm test && npm run test:rules && npm run test:e2e` 全过
- [ ] 安全规则**不用改**（`users/{uid}/**` 已覆盖），除非你要放在 `users/` 以外（不建议）
- [ ] 若用到「范围查询 + 排序不同字段」的复合查询，在 `firestore.indexes.json` 加索引
- [ ] 在 `tests/e2e/` 加一个主要流程的测试
- [ ] 在 `CLAUDE.md` 的「模块一览」加一行
- [ ] 手机宽度（390px）和深色模式下看过；外观照 CLAUDE.md「设计风格」（用 index.css 的共用 class、CSS 变量，空状态用 `<Empty>` 小狐狸）
- [ ] 底部导航超过 5～6 项会变窄/可横向滚动；模块很多时考虑调整 `navOrder`
