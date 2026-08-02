import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import { createBirthProfile, createGuestSession } from './api'
import { cities } from './cities'
import type { TimePeriod } from './types'

type PickerType = 'date' | 'time' | 'city'

const formatDateForDisplay = (value: string) => (value ? value.replaceAll('-', '/') : '请选择日期')

export function BirthPage() {
  const navigate = useNavigate()

  // 表单真实状态（数据流不变：提交时转成后端字段）
  const [birthDate, setBirthDate] = useState('1998-05-20')
  const [birthTime, setBirthTime] = useState('14:30')
  const [unknownTime, setUnknownTime] = useState(false)
  const [cityId, setCityId] = useState('beijing')
  const [gender, setGender] = useState<'男' | '女'>('男')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 弹层状态
  const [activePicker, setActivePicker] = useState<PickerType | null>(null)
  const [draftDate, setDraftDate] = useState(birthDate)
  const [draftTime, setDraftTime] = useState(birthTime)
  const [draftUnknown, setDraftUnknown] = useState(unknownTime)
  const [cityQuery, setCityQuery] = useState('')

  const selectedCity = cities.find((item) => item.id === cityId)
  const cityName = selectedCity?.name ?? '请选择城市'

  const filteredCities = useMemo(() => {
    const keyword = cityQuery.trim()
    return keyword ? cities.filter((item) => item.name.includes(keyword)) : cities
  }, [cityQuery])

  function openPicker(type: PickerType) {
    if (type === 'date') setDraftDate(birthDate)
    if (type === 'time') {
      setDraftTime(birthTime)
      setDraftUnknown(unknownTime)
    }
    if (type === 'city') setCityQuery('')
    setActivePicker(type)
  }

  function closePicker() {
    setActivePicker(null)
  }

  function saveDate() {
    if (draftDate) setBirthDate(draftDate)
    closePicker()
  }

  function saveTime() {
    setUnknownTime(draftUnknown)
    if (!draftUnknown && draftTime) setBirthTime(draftTime)
    closePicker()
  }

  function commitCity(id: string) {
    setCityId(id)
    setCityQuery('')
    closePicker()
  }

  function handleCitySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const keyword = cityQuery.trim()
    if (!keyword) {
      closePicker()
      return
    }
    const exact = cities.find((item) => item.name === keyword)
    const next = exact ?? filteredCities[0]
    if (next) commitCity(next.id)
  }

  async function handleSubmit() {
    setError('')

    if (!birthDate) {
      setError('请选择出生日期')
      return
    }
    if (!selectedCity) {
      setError('请选择出生城市')
      return
    }

    setIsSubmitting(true)
    try {
      // 流程起点获取访客会话：先存令牌，后续受保护请求才会自动带上 Authorization
      const guest = await createGuestSession()
      sessionStorage.setItem(TOKEN_STORAGE_KEY, guest.token)
      sessionStorage.setItem('fating:user-id', guest.user_id)
      const timePeriod: TimePeriod = unknownTime ? 'unknown' : 'exact'
      const chart = await createBirthProfile({
        birth_date: birthDate,
        exact_time: unknownTime ? null : birthTime,
        time_period: timePeriod,
        city: selectedCity.name,
        latitude: selectedCity.latitude,
        longitude: selectedCity.longitude,
        gender: gender === '女' ? 'female' : 'male',
      })
      // 保存出生日期，供后续"关系偏好"页自动推算年龄，避免重复填写
      sessionStorage.setItem('fating:birth-date', birthDate)
      sessionStorage.setItem('fating:chart', JSON.stringify(chart))
      navigate('/onboarding/result')
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '命盘生成失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  const cityCountText = cityQuery.trim() ? `${filteredCities.length} 个匹配` : ''
  const showCityEmpty = Boolean(cityQuery.trim()) && filteredCities.length === 0
  const citySaveLabel = cityQuery.trim() ? `使用“${cityQuery.trim()}”` : '使用此城市'

  return (
    <AppShell>
      <section className="screen birth-form-screen">
        <div className="topline">
          <button className="icon-button" type="button" aria-label="返回" onClick={() => navigate('/')}>
            <Icon name="back" />
          </button>
          <span />
        </div>
        <h1 className="page-title">输入出生信息</h1>
        <p className="page-sub subtle">用于计算八字五行</p>

        <div className="fields">
          <button
            className="field field-button"
            type="button"
            data-picker="date"
            aria-label={`选择出生日期，当前 ${birthDate}`}
            onClick={() => openPicker('date')}
          >
            <Icon name="calendar" />
            <div>
              <span>出生日期</span>
              <strong>{birthDate}</strong>
            </div>
            <b className="chev">›</b>
          </button>

          <button
            className="field field-button field-time"
            type="button"
            data-picker="time"
            aria-label={`选择出生时间，当前 ${unknownTime ? '不确定' : birthTime}`}
            onClick={() => openPicker('time')}
          >
            <Icon name="clock" />
            <div>
              <span>出生时间</span>
              <strong>{unknownTime ? '时间未知' : birthTime}</strong>
            </div>
            <span className={`pill unknown-toggle${unknownTime ? ' selected' : ''}`}>
              {unknownTime ? '已设为未知' : '不确定时间'}
            </span>
          </button>

          <button
            className="field field-button"
            type="button"
            data-picker="city"
            aria-label={`选择出生城市，当前 ${cityName}`}
            onClick={() => openPicker('city')}
          >
            <Icon name="pin" />
            <div>
              <span>出生城市</span>
              <strong>{cityName}</strong>
            </div>
            <b className="chev">›</b>
          </button>

          <div className="field gender-field">
            <Icon name="user" />
            <div>
              <span id="genderLabel">性别</span>
              <div className="gender" role="radiogroup" aria-labelledby="genderLabel">
                {(['男', '女'] as const).map((value) => (
                  <button
                    key={value}
                    className={`gender-choice${gender === value ? ' selected' : ''}`}
                    type="button"
                    role="radio"
                    aria-checked={gender === value}
                    data-gender={value}
                    onClick={() => setGender(value)}
                  >
                    <i className="gender-indicator" aria-hidden="true" />
                    <b>{value}</b>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="picker-overlay" id="pickerOverlay" hidden={!activePicker} onClick={(event) => {
          if (event.target === event.currentTarget) closePicker()
        }}>
          <section className="picker-sheet" role="dialog" aria-modal="true" aria-labelledby="pickerTitle">
            <div id="pickerContent">
              {activePicker === 'date' && (
                <>
                  <div className="picker-head">
                    <h2 id="pickerTitle">选择出生日期</h2>
                    <button type="button" data-picker-close onClick={closePicker}>
                      取消
                    </button>
                  </div>
                  <label className="picker-date-shell">
                    <input
                      type="date"
                      value={draftDate}
                      min="1940-01-01"
                      max="2026-08-01"
                      aria-label="出生日期"
                      autoFocus
                      onChange={(event) => setDraftDate(event.target.value)}
                    />
                    <span>{formatDateForDisplay(draftDate)}</span>
                    <Icon name="calendar" />
                  </label>
                  <button className="action picker-save" type="button" onClick={saveDate}>
                    确定
                  </button>
                </>
              )}

              {activePicker === 'time' && (
                <>
                  <div className="picker-head">
                    <h2 id="pickerTitle">选择出生时间</h2>
                    <button type="button" data-picker-close onClick={closePicker}>
                      取消
                    </button>
                  </div>
                  <input
                    className="picker-input"
                    type="time"
                    value={draftTime}
                    step={300}
                    aria-label="出生时间"
                    disabled={draftUnknown}
                    autoFocus
                    onChange={(event) => setDraftTime(event.target.value)}
                  />
                  <button
                    className={`time-unknown-option${draftUnknown ? ' selected' : ''}`}
                    type="button"
                    aria-pressed={draftUnknown}
                    onClick={() => setDraftUnknown((prev) => !prev)}
                  >
                    <span>
                      <strong>不确定出生时间</strong>
                      <small>不知道准确时间时可以选择此项</small>
                    </span>
                    <i aria-hidden="true" />
                  </button>
                  <button className="action picker-save" type="button" onClick={saveTime}>
                    确定
                  </button>
                </>
              )}

              {activePicker === 'city' && (
                <>
                  <div className="picker-head">
                    <h2 id="pickerTitle">选择出生城市</h2>
                    <button type="button" data-picker-close onClick={closePicker}>
                      取消
                    </button>
                  </div>
                  <form className="city-picker" onSubmit={handleCitySubmit}>
                    <label className="city-search">
                      <Icon name="search" />
                      <input
                        type="search"
                        value={cityQuery}
                        placeholder="搜索城市名称"
                        maxLength={48}
                        autoComplete="address-level2"
                        aria-label="搜索城市"
                        aria-describedby="cityHint"
                        autoFocus
                        onChange={(event) => setCityQuery(event.target.value)}
                      />
                    </label>
                    <p className="city-hint" id="cityHint">
                      当前：{cityName} · 支持搜索国内主要城市
                    </p>
                    <div className="city-section-head">
                      <span>常用城市</span>
                      <span aria-live="polite">{cityCountText}</span>
                    </div>
                    <div className="city-results">
                      <div className="city-grid">
                        {filteredCities.map((city) => (
                          <button
                            key={city.id}
                            type="button"
                            role="option"
                            aria-selected={city.id === cityId}
                            className={`city-option${city.id === cityId ? ' selected' : ''}`}
                            onClick={() => commitCity(city.id)}
                          >
                            {city.name}
                          </button>
                        ))}
                      </div>
                      <p className="city-empty" hidden={!showCityEmpty}>
                        没有匹配的城市，换个关键词试试
                      </p>
                    </div>
                    <button
                      className="action picker-save city-save"
                      type="submit"
                      disabled={showCityEmpty}
                    >
                      {showCityEmpty ? '未找到城市' : citySaveLabel}
                    </button>
                  </form>
                </>
              )}
            </div>
          </section>
        </div>

        <div className="form-actions">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="action" type="button" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? '正在推演命盘…' : '生成我的五行人格卡'}
          </button>
          <p className="privacy">我们不会向其他用户公开你的出生信息</p>
        </div>
      </section>
    </AppShell>
  )
}
