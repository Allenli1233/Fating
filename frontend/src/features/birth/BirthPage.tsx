import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import { createBirthProfile, createGuestSession } from './api'
import { cities } from './cities'
import type { TimePeriod } from './types'

const timeOptions: Array<{ value: TimePeriod; label: string; hint: string }> = [
  { value: 'exact', label: '准确时间', hint: '知道具体几点' },
  { value: 'morning', label: '上午', hint: '06:00–11:59' },
  { value: 'afternoon', label: '下午', hint: '12:00–17:59' },
  { value: 'unknown', label: '不清楚', hint: '系统稳定估算' },
]

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M8 3v4m8-4v4M3 10h18" />
  </svg>
)
const ClockIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)
const PinIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21s7-5.1 7-12a7 7 0 1 0-14 0c0 6.9 7 12 7 12Z" />
    <circle cx="12" cy="9" r="2.5" />
  </svg>
)
const UserIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c.5-5 3.2-7 8-7s7.5 2 8 7" />
  </svg>
)

export function BirthPage() {
  const navigate = useNavigate()
  const [birthDate, setBirthDate] = useState('')
  const [exactTime, setExactTime] = useState('12:00')
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('exact')
  const [cityId, setCityId] = useState('beijing')
  const [gender, setGender] = useState('female')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!birthDate) {
      setError('请选择出生日期')
      return
    }

    const city = cities.find((item) => item.id === cityId)
    if (!city) {
      setError('请选择出生城市')
      return
    }

    setIsSubmitting(true)
    try {
      // 流程起点获取访客会话：先存令牌，后续受保护请求才会自动带上 Authorization
      const guest = await createGuestSession()
      sessionStorage.setItem(TOKEN_STORAGE_KEY, guest.token)
      sessionStorage.setItem('fating:user-id', guest.user_id)
      const chart = await createBirthProfile({
        birth_date: birthDate,
        exact_time: timePeriod === 'exact' ? exactTime : null,
        time_period: timePeriod,
        city: city.name,
        latitude: city.latitude,
        longitude: city.longitude,
        gender,
      })
      sessionStorage.setItem('fating:chart', JSON.stringify(chart))
      navigate('/onboarding/result')
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '命盘生成失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppShell>
      <main className="birth-page">
        <header className="flow-header">
          <Link className="back-link" to="/" aria-label="返回首页">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <div className="flow-progress" aria-label="步骤 1，共 3 步">
            <span className="flow-progress__active" />
            <span />
            <span />
          </div>
          <span className="flow-step">01 / 03</span>
        </header>

        <section className="birth-intro">
          <span className="section-kicker">建立你的五行坐标</span>
          <h1 aria-label="出生信息">输入出生信息</h1>
          <p>用于计算真太阳时与四柱命盘，信息不会出现在公开资料中。</p>
        </section>

        <form className="birth-form" onSubmit={handleSubmit}>
          <label className="field-card">
            <span className="field-card__icon" aria-hidden="true">
              <CalendarIcon />
            </span>
            <span className="field-card__body">
              <span className="field-card__label">出生日期</span>
              <input
                type="date"
                value={birthDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(event) => setBirthDate(event.target.value)}
                required
              />
            </span>
          </label>

          <fieldset className="form-fieldset">
            <legend>时间精度</legend>
            <div className="time-grid">
              {timeOptions.map((option) => (
                <label className="choice-card" key={option.value}>
                  <input
                    type="radio"
                    name="time-period"
                    value={option.value}
                    checked={timePeriod === option.value}
                    onChange={() => setTimePeriod(option.value)}
                  />
                  <span className="choice-card__copy">
                    <strong>{option.label}</strong>
                    <small>{option.hint}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {timePeriod === 'exact' && (
            <label className="field-card">
              <span className="field-card__icon" aria-hidden="true">
                <ClockIcon />
              </span>
              <span className="field-card__body">
                <span className="field-card__label">出生时间</span>
                <input type="time" value={exactTime} onChange={(event) => setExactTime(event.target.value)} required />
              </span>
            </label>
          )}

          <label className="field-card">
            <span className="field-card__icon" aria-hidden="true">
              <PinIcon />
            </span>
            <span className="field-card__body">
              <span className="field-card__label">出生城市</span>
              <select aria-label="出生城市" value={cityId} onChange={(event) => setCityId(event.target.value)}>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </span>
            <span className="field-card__chev" aria-hidden="true">
              ›
            </span>
          </label>

          <fieldset className="form-fieldset gender-fieldset">
            <legend>
              <span className="field-card__icon field-card__icon--inline" aria-hidden="true">
                <UserIcon />
              </span>
              性别
            </legend>
            <div className="gender-grid">
              {[
                ['female', '女性'],
                ['male', '男性'],
                ['other', '其他'],
              ].map(([value, label]) => (
                <label className="gender-option" key={value}>
                  <input
                    type="radio"
                    name="gender"
                    value={value}
                    checked={gender === value}
                    onChange={() => setGender(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button className="submit-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? '正在推演命盘…' : '生成我的五行人格卡'}
            {!isSubmitting && <span aria-hidden="true">→</span>}
          </button>
          <p className="birth-privacy">我们不会向其他用户公开你的出生信息</p>
        </form>
      </main>
    </AppShell>
  )
}
