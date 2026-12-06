import { patchDoc, putDoc } from '../../core/db'
import { toast } from '../../core/toast'
import { COLLECTIONS, STUDY_SETTINGS_DOC_ID, currentVersion, type StudyPlan, type StudySettings } from '../../schema'

export function saveStudySettings(uid: string, existing: StudySettings | null, patch: Pick<StudySettings, 'githubLogin' | 'weeklyGoalDays'>) {
  const now = Date.now()
  putDoc<StudySettings>(uid, COLLECTIONS.studySettings, {
    id: STUDY_SETTINGS_DOC_ID,
    schemaVersion: currentVersion(COLLECTIONS.studySettings),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    ...patch,
  }).catch((e: Error) => {
    console.error(e)
    toast(`保存失败：${e.message}`, 'error', 5000)
  })
}

export function updatePlan(uid: string, planId: string, patch: Partial<Pick<StudyPlan, 'name' | 'weeklyGoal' | 'lessons'>>) {
  patchDoc<StudyPlan>(uid, COLLECTIONS.studyPlans, planId, patch)
}
