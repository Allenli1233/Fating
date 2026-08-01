import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import { getNextRecommendation, startConversation, type Recommendation } from './api'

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
      <main className="discover-page">
        <header className="discover-header">
          <Link className="brand-mark" to="/">FATING</Link>
          <span>{recommendation?.remaining_daily_opportunities ?? '—'} 次今日机会</span>
        </header>
        <section className="discover-intro">
          <span className="section-kicker">DAILY RESONANCE · 今日共振</span>
          <h1>今日推荐</h1>
          <p>先感受能量与对话，再决定是否认识真实的彼此。</p>
        </section>

        {busy && !recommendation && <div className="recommendation-state">正在寻找与你同频的人…</div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {recommendation && (
          <article className="recommendation-card">
            <div className="anonymous-orbit" aria-label="匿名头像"><span>未</span></div>
            <div className="recommendation-card__title">
              <span>匿名缘分 · {recommendation.candidate_day_master}</span>
              <strong>{recommendation.directional_relation}</strong>
              <small>{recommendation.relationship_type}</small>
            </div>
            <div className="keyword-row">
              {recommendation.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}
            </div>
            <p className="recommendation-reason">{recommendation.reason}</p>
            <blockquote>
              <span>建议破冰问题</span>
              “{recommendation.icebreaker}”
            </blockquote>
            <div className="recommendation-actions">
              <button className="secondary-button" type="button" disabled={busy} onClick={() => void loadRecommendation()}>
                换一个
              </button>
              <button className="submit-button" type="button" disabled={busy} onClick={() => void handleStartConversation()}>
                {busy ? '正在连接…' : '开始匿名聊天'} <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>
        )}
      </main>
    </AppShell>
  )
}
