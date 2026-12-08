import { NavLink, Route, Routes } from 'react-router-dom'
import { PageHeader } from '../../components/ui'
import { GithubView } from './GithubView'
import { PlanView } from './PlanView'

const tabs = [
  { to: '/study', label: '课程进度', end: true },
  { to: '/study/github', label: 'GitHub' },
]

export default function StudyPage() {
  return (
    <div className="page">
      <PageHeader title="学习" />
      <nav className="subnav" aria-label="学习">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<PlanView />} />
        <Route path="github" element={<GithubView />} />
      </Routes>
    </div>
  )
}
