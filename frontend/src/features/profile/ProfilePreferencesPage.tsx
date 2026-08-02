import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import type { ReactNode } from 'react'

import { AppShell } from '../../components/AppShell'
import { CityPicker } from '../../components/CityPicker'
import { cities } from '../birth/cities'
import { ApiError } from '../../lib/api'
import { updateProfile, type ProfileUpdatePayload } from './api'

const cityOptions = cities.map((city) => ({ value: city.name, label: city.name }))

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

const heartIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>
)
const userIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c.5-5 3.2-7 8-7s7.5 2 8 7" /></svg>
)
const sparkIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7L12 2Z" /></svg>
)

const interestOptions = ['电影', '徒步', '咖啡', '音乐', '阅读', '摄影', '旅行', '运动']
const goalOptions: Array<{ value: ProfileUpdatePayload['relationship_goal']; label: string }> = [
  { value: 'friends', label: '认识朋友' },
  { value: 'local', label: '同城搭子' },
  { value: 'emotional', label: '情绪分享' },
  { value: 'romance', label: '谈恋爱' },
]
const modeOptions: Array<{
  value: ProfileUpdatePayload['relationship_mode']
  label: string
  element: string
  icon: ReactNode
  description: string
}> = [
  { value: 'gentle', label: '温和滋养', element: '生我', icon: heartIcon, description: '舒服陪伴，慢慢建立信任' },
  { value: 'resonance', label: '同频共鸣', element: '同我', icon: userIcon, description: '价值观相近，容易彼此理解' },
  { value: 'growth', label: '互相推动', element: '我生', icon: sparkIcon, description: '互补协作，一起成长' },
  { value: 'spark', label: '火花碰撞', element: '克我', icon: sparkIcon, description: '有张力，也有新鲜感' },
  { value: 'explore', label: '随缘探索', element: '我克', icon: heartIcon, description: '保持开放，不预设答案' },
]

export function ProfilePreferencesPage() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('体验者')
  // 年龄由出生页收集的出生日期自动推算，不再让用户重复填写
  const age = deriveAge(sessionStorage.getItem('fating:birth-date') ?? '')
  const [city, setCity] = useState('成都市')
  const [interests, setInterests] = useState<string[]>([])
  const [goal, setGoal] = useState<ProfileUpdatePayload['relationship_goal']>('friends')
  const [mode, setMode] = useState<ProfileUpdatePayload['relationship_mode']>('gentle')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function toggleInterest(interest: string) {
    setInterests((current) =>
      current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest],
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const userId = sessionStorage.getItem('fating:user-id')
    if (!userId) {
      setError('体验身份已失效，请返回重新生成命盘')
      return
    }
    setError('')
    setIsSubmitting(true)
    try {
      const result = await updateProfile(userId, {
        nickname,
        age,
        city,
        avatar_key: 'five-elements-orbit',
        relationship_goal: goal,
        relationship_mode: mode,
        interests,
        visibility: { nickname: true, city: true, interests: true },
      })
      sessionStorage.setItem('fating:profile', JSON.stringify(result))
      navigate('/discover')
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '资料保存失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppShell>
      <main className="profile-page">
        <header className="flow-header">
          <Link className="back-link" to="/onboarding/result" aria-label="返回命盘结果">←</Link>
          <div className="flow-progress" aria-label="步骤 2，共 3 步">
            <span className="flow-progress__active" />
            <span className="flow-progress__active" />
            <span />
          </div>
          <span className="flow-step">02 / 03</span>
        </header>

        <section className="birth-intro profile-intro">
          <span className="section-kicker">让推荐更懂你</span>
          <h1>完善你的关系偏好</h1>
          <p>这些选择会影响推荐排序，但不会把你限制在一种关系里。</p>
        </section>

        <form className="birth-form" onSubmit={handleSubmit}>
          <div className="profile-row">
            <label className="form-field">
              <span>昵称</span>
              <input value={nickname} onChange={(event) => setNickname(event.target.value)} minLength={2} required />
            </label>
            <div className="form-field profile-age">
              <span>年龄</span>
              <output className="profile-age__value" title="根据出生日期自动计算">{age}</output>
            </div>
          </div>

          <CityPicker label="所在城市" value={city} options={cityOptions} onChange={setCity} />

          <fieldset className="form-fieldset">
            <legend>兴趣标签 <small>选填，想选几个都行</small></legend>
            <div className="tag-grid">
              {interestOptions.map((interest) => (
                <label className="tag-option" key={interest}>
                  <input
                    type="checkbox"
                    checked={interests.includes(interest)}
                    onChange={() => toggleInterest(interest)}
                  />
                  <span>{interest}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="form-fieldset">
            <legend>你更期待</legend>
            <div className="goal-grid">
              {goalOptions.map((option) => (
                <label className="gender-option" key={option.value}>
                  <input
                    type="radio"
                    name="goal"
                    value={option.value}
                    checked={goal === option.value}
                    onChange={() => setGoal(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="form-fieldset">
            <legend>选择相处模式</legend>
            <div className="mode-list">
              {modeOptions.map((option) => (
                <label className="mode-option" key={option.value}>
                  <input
                    type="radio"
                    name="mode"
                    value={option.value}
                    aria-label={option.label}
                    checked={mode === option.value}
                    onChange={() => setMode(option.value)}
                  />
                  <span>
                    <span className="mode-option__icon" aria-hidden="true">{option.icon}</span>
                    <span className="mode-option__copy">
                      <strong>{option.label}<em>{option.element}</em></strong>
                      <small>{option.description}</small>
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="submit-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? '正在保存…' : '保存并查看推荐'}
            {!isSubmitting && <span aria-hidden="true">→</span>}
          </button>
        </form>
      </main>
    </AppShell>
  )
}
