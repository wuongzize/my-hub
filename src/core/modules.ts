import type { ComponentType, LazyExoticComponent } from 'react'
import type { CollectionName } from '../schema'

/**
 * 模块定义。每个模块在 src/modules/<id>/index.ts 默认导出一个 HubModule，
 * 再到 src/modules/registry.ts 登记一行，导航 / 路由 / 首页卡片 / 全局备份就都自动接上了。
 */
export interface HubModule {
  /** 唯一 id，小写英文，与文件夹名、集合名前缀一致，例如 'finance' */
  id: string
  /** 显示名称（导航、标题），例如 '记账' */
  title: string
  /** 备用图标，一个 emoji（没有 NavIcon 时使用） */
  icon: string
  /** 手绘风线条图标组件（推荐，见 src/components/icons.tsx），颜色跟随 currentColor */
  NavIcon?: ComponentType
  /** 路由前缀，例如 '/finance'。模块页面挂在 `${path}/*`，内部可再用 <Routes> 分子页面 */
  path: string
  /** 导航排序，小的在前 */
  navOrder: number
  /** 模块主页面，务必用 React.lazy 引入，让每个模块单独打包 */
  Page: LazyExoticComponent<ComponentType>
  /** 首页 dashboard 卡片（可选，可多张）。卡片要轻量，不要 lazy。 */
  dashboardCards?: DashboardCard[]
  /** 本模块用到的 Firestore 集合，会自动加入全局备份 */
  collections: CollectionName[]
}

export interface DashboardCard {
  id: string
  /** 首页排序，小的在前 */
  order: number
  Component: ComponentType
}
