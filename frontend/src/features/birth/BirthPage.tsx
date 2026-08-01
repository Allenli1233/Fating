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
            ←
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
          <label className="form-field">
            <span>出生日期</span>
            <input
              type="date"
              value={birthDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setBirthDate(event.target.value)}
              required
            />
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
            <label className="form-field">
              <span>出生时间</span>
              <input type="time" value={exactTime} onChange={(event) => setExactTime(event.target.value)} required />
            </label>
          )}

          <label className="form-field">
            <span>出生城市</span>
            <select value={cityId} onChange={(event) => setCityId(event.target.value)}>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="form-fieldset gender-fieldset">
            <legend>性别</legend>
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

          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="submit-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? '正在推演命盘…' : '生成你的命盘'}
            {!isSubmitting && <span aria-hidden="true">→</span>}
          </button>
        </form>
      </main>
    </AppShell>
  )
}
