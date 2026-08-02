import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { relationshipModes, selfElement } from '../shared/relationshipData'
import { ApiError } from '../../lib/api'
import { updateProfile, type ProfileUpdatePayload } from './api'

type RelationshipModeEnum = ProfileUpdatePayload['relationship_mode']

// relationshipModes 顺序与后端枚举一一对应：
// 温和滋养/同频共鸣/互相推动/火花碰撞/随缘探索 → gentle/resonance/growth/spark/explore
const MODE_ENUMS: RelationshipModeEnum[] = ['gentle', 'resonance', 'growth', 'spark', 'explore']

/** 根据出生日期推算年龄（夹到后端要求的 18–80）；缺失出生日期时回退 26。 */
function deriveAge(birthDate: string): number {
  if (!birthDate) return 26
  const born = new Date(birthDate)
  if (Number.isNaN(born.getTime())) return 26
  const now = new Date()
  let age = now.getFullYear() - born.getFullYear()
  const monthDiff = now.getMonth() - born.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < born.getDate())) {
    age -= 1
  }
  return Math.min(80, Math.max(18, age))
}

export function ProfilePreferencesPage() {
  const navigate = useNavigate()
  const [selectedMode, setSelectedMode] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 复刻原型 screen3：只选相处模式，选中即持久化并进入今日推荐。
  // 昵称/年龄/城市/兴趣/目的等用合理默认，不再在此页采集（与原型一致）。
  async function selectMode(index: number) {
    if (isSubmitting) return
    setSelectedMode(index)

    const userId = sessionStorage.getItem('fating:user-id')
    if (!userId) {
      setError('体验身份已失效，请返回重新生成命盘')
      return
    }

    setError('')
    setIsSubmitting(true)
    const age = deriveAge(sessionStorage.getItem('fating:birth-date') ?? '')
    try {
      const result = await updateProfile(userId, {
        nickname: '体验者',
        age,
        city: '成都市',
        avatar_key: 'five-elements-orbit',
        relationship_goal: 'friends',
        relationship_mode: MODE_ENUMS[index],
        interests: [],
        visibility: { nickname: true, city: true, interests: true },
      })
      sessionStorage.setItem('fating:profile', JSON.stringify(result))
      navigate('/discover')
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '资料保存失败，请稍后重试')
      // 保存失败也兜底进入推荐页，不阻断体验流程
      navigate('/discover')
    }
  }

  return (
    <AppShell>
      <section className="screen">
        <div className="topline">
          <button className="icon-button" type="button" aria-label="返回" onClick={() => navigate(-1)}>
            <Icon name="back" />
          </button>
          <h2>选择相处模式</h2>
          <span />
        </div>
        <p className="page-sub subtle">以{selfElement}为中心，选择你想探索的五行关系</p>
        <div className="mode-list">
          {relationshipModes.map((mode, index) => (
            <button
              key={mode.title}
              className={selectedMode === index ? 'mode selected' : 'mode'}
              type="button"
              aria-label={`${mode.title}，${mode.description}`}
              disabled={isSubmitting}
              onClick={() => void selectMode(index)}
            >
              <span className="mode-icon">
                <Icon name={mode.icon} />
              </span>
              <span className="mode-copy">
                <strong>
                  {mode.title}
                  <em>{mode.elements}</em>
                </strong>
                <span>{mode.description}</span>
              </span>
            </button>
          ))}
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <p className="selection-note">选择后将按相生相克关系推荐</p>
      </section>
    </AppShell>
  )
}
