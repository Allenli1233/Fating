import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { TOKEN_STORAGE_KEY } from '../../lib/api'
import { continueMatch } from '../moderation/api'
import { SafetyMenu } from '../moderation/SafetyMenu'
import { acceptDemoSynastry, requestSynastry } from './api'

export function RevealPage() {
  const { matchId = '' } = useParams(); const navigate = useNavigate()
  const profile = JSON.parse(sessionStorage.getItem('fating:reveal-profile') || '{}')
  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}')
  const conversation = JSON.parse(sessionStorage.getItem('fating:conversation') || '{}')
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const [continuing, setContinuing] = useState(false); const [continued, setContinued] = useState(false)

  async function keepInTouch() {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return
    setContinuing(true); setError('')
    try {
      await continueMatch(matchId)
      setContinued(true)
    } catch { setError('继续认识失败，请重试') } finally { setContinuing(false) }
  }

  async function createReport() {
    // 发起方身份由令牌决定；仅校验会话是否仍有效
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return
    setBusy(true); setError('')
    try {
      const request = await requestSynastry(matchId)
      await acceptDemoSynastry(request.request_id, recommendation.candidate_id)
      navigate(`/matches/${matchId}/report`)
    } catch { setError('合盘邀请暂时失败，请重试'); setBusy(false) }
  }

  const nickname = String(profile.nickname || '同频旅人')
  const candidateElement = String(recommendation.candidate_day_master || '').slice(-1) || '缘'
  const interests: string[] = Array.isArray(profile.interests) ? profile.interests : []
  const viewerMaster = String(recommendation.viewer_day_master || '你')
  const candidateMaster = String(recommendation.candidate_day_master || '对方')
  const relationLabel = [recommendation.relationship_type, recommendation.directional_relation]
    .filter(Boolean).join(' · ') || '同频关系'

  return (
    <AppShell>
      <main className="reveal-screen">
        <header className="reveal-topline">
          <Link className="icon-button" to={`/conversations/${conversation.id || ''}`} aria-label="返回聊天">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <span className="section-kicker">IDENTITY REVEAL · 缘分揭晓</span>
          <span aria-hidden="true" style={{ width: '2.75rem' }} />
        </header>

        <div className="reveal-heading">
          <h1>资料已解锁</h1>
          <p>聊出来的默契，让你们看见了彼此</p>
        </div>

        <div className="reveal-avatar">
          <span className="reveal-avatar__inner">{nickname.slice(0, 1)}</span>
          <span className="reveal-avatar__badge" aria-label={`对方五行属性 ${candidateElement}`}>{candidateElement}</span>
        </div>

        <h2 className="reveal-name">{nickname}</h2>
        <div className="reveal-meta">{String(profile.city || '城市暂未公开')} · 日主{candidateMaster}</div>

        {interests.length > 0 && (
          <div className="chips">
            {interests.map((item) => <span className="pill" key={item}>{item}</span>)}
          </div>
        )}

        <section className="fit-card" aria-label="你们的契合">
          <div className="fit-pair">
            <b>{viewerMaster}</b>
            <i />
            <em>{relationLabel}</em>
            <i />
            <b>{candidateMaster}</b>
          </div>
          <p>你们已经用真诚的对话完成了第一次相遇，接下来可以共同解锁更深的关系洞察。</p>
        </section>

        <p className="reveal-copy">双方同意后，我们会基于两份命盘结构生成合盘报告——你的原始出生信息不会向对方展示。</p>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="reveal-footer">
          <button className="action" type="button" disabled={busy} onClick={() => void createReport()}>
            {busy ? '正在获得对方同意…' : '双方同意，生成合盘报告'}
          </button>
          <button className="action secondary" type="button" disabled={continuing || continued} onClick={() => void keepInTouch()}>
            {continued ? '已加入联系人' : continuing ? '正在添加…' : '继续认识，加为联系人'}
          </button>
          <Link className="text-link" to={`/conversations/${conversation.id || ''}`}>继续聊天</Link>
          <SafetyMenu matchId={matchId} otherUserId={String(recommendation.candidate_id || '')} />
        </div>
      </main>
    </AppShell>
  )
}
