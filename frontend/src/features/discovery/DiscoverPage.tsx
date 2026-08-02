import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import { getNextRecommendation, startConversation, type Recommendation } from './api'

// 五行方向关系的简短中文标注（连接线上显示，避免露出内部枚举值如 generate_me）
const RELATION_SHORT: Record<string, string> = {
  same: '同频',
  i_generate: '你滋养TA',
  generate_me: 'TA滋养你',
  i_control: '你推动TA',
  control_me: 'TA激发你',
}

export function DiscoverPage() {
  const navigate = useNavigate()
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const initialLoadStarted = useRef(false)

  const loadRecommendation = useCallback(async () => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY)
    if (!token) {
      setError('体验身份已失效，请重新开始')
      setBusy(false)
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await getNextRecommendation()
      sessionStorage.setItem('fating:recommendation', JSON.stringify(result))
      setRecommendation(result)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '暂时无法获取推荐')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    if (initialLoadStarted.current) return
    initialLoadStarted.current = true
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY)
    if (!token) return
    getNextRecommendation()
      .then((result) => {
        sessionStorage.setItem('fating:recommendation', JSON.stringify(result))
        setRecommendation(result)
      })
      .catch((caught) => setError(caught instanceof ApiError ? caught.message : '暂时无法获取推荐'))
      .finally(() => setBusy(false))
  }, [])

  async function handleStartConversation() {
    if (!recommendation) return
    setBusy(true)
    setError('')
    try {
      const conversation = await startConversation(recommendation.match_id)
      sessionStorage.setItem('fating:conversation', JSON.stringify(conversation))
      navigate(`/conversations/${conversation.id}`)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '创建聊天失败，请重试')
      setBusy(false)
    }
  }

  return (
    <AppShell>
      <main className="recommendation-screen">
        <header className="rec-topline">
          <Link className="brand-mark" to="/">FATING</Link>
          <span className="rec-count">今日剩余 {recommendation?.remaining_daily_opportunities ?? '—'} 次</span>
        </header>
        <div className="rec-heading">
          <span className="section-kicker">DAILY RESONANCE · 今日共振</span>
          <h1>今日推荐</h1>
        </div>

        {busy && !recommendation && <div className="screen-state">正在寻找与你同频的人…</div>}
        {error && !recommendation && <p className="form-error" role="alert">{error}</p>}

        {recommendation && (
          <>
            <div className="match-rings" aria-hidden="true">
              <div className="person-ring me">
                <div>
                  <small>你</small>
                  <strong>{recommendation.viewer_day_master}</strong>
                </div>
              </div>
              <div className="ring-link">
                <svg className="link-plant" viewBox="0 0 48 48" aria-hidden="true">
                  <path d="M24 42V21" />
                  <path d="M24 30c-6.8-.6-11.2-5-12.6-11.8C18.2 18.8 22.6 23 24 30Z" />
                  <path d="M24 23c1-7.6 5.7-12.2 13.2-13.2C36.2 17.4 31.6 22 24 23Z" />
                </svg>
                <i className="link-line" />
                <em>{RELATION_SHORT[recommendation.directional_relation] ?? recommendation.relationship_type}</em>
              </div>
              <div className="person-ring">
                <div>
                  <small>对方</small>
                  <strong>{recommendation.candidate_day_master}</strong>
                </div>
              </div>
            </div>

            <div className="match-copy">
              <h2>
                {recommendation.viewer_day_master} × {recommendation.candidate_day_master}
                <em>{recommendation.relationship_type}</em>
              </h2>
              <p>{recommendation.reason}</p>
              <div className="keywords">
                {recommendation.keywords.map((keyword) => (
                  <span className="pill" key={keyword}>{keyword}</span>
                ))}
              </div>
            </div>

            <section className="conversation-spark" aria-label="今日破冰">
              <div className="conversation-head">
                <span>今日破冰</span>
                <em>{recommendation.relationship_type}</em>
              </div>
              <p>{recommendation.icebreaker}</p>
              <small>先从这句开始，比寒暄更容易聊出真实的彼此。</small>
            </section>

            {error && <p className="form-error" role="alert">{error}</p>}

            <div className="match-actions">
              <button className="action secondary" type="button" disabled={busy} onClick={() => void loadRecommendation()}>
                换一个
              </button>
              <button className="action" type="button" disabled={busy} onClick={() => void handleStartConversation()}>
                {busy ? '正在连接…' : '开始匿名聊天'}
                {!busy && <span className="action__arrow" aria-hidden="true">→</span>}
              </button>
            </div>
          </>
        )}
      </main>
    </AppShell>
  )
}
