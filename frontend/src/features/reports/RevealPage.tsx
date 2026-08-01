import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { TOKEN_STORAGE_KEY } from '../../lib/api'
import { acceptDemoSynastry, requestSynastry } from './api'

export function RevealPage() {
  const { matchId = '' } = useParams(); const navigate = useNavigate()
  const profile = JSON.parse(sessionStorage.getItem('fating:reveal-profile') || '{}')
  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}')
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  async function createReport() {
    // 发起方身份由令牌决定；仅校验会话是否仍有效
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return
    setBusy(true); setError('')
    try { const request = await requestSynastry(matchId); await acceptDemoSynastry(request.request_id, recommendation.candidate_id); navigate(`/matches/${matchId}/report`) }
    catch { setError('合盘邀请暂时失败，请重试'); setBusy(false) }
  }
  return <AppShell><main className="reveal-page"><span className="section-kicker">IDENTITY REVEAL · 缘分揭晓</span><h1>终于，认识真实的彼此</h1>
    <div className="revealed-avatar"><span>{String(profile.nickname || '缘').slice(0, 1)}</span></div>
    <section className="identity-card"><small>你的匿名缘分</small><h2>{String(profile.nickname || '同频旅人')}</h2><p>{String(profile.city || '城市暂未公开')}</p>{Array.isArray(profile.interests) && <div className="keyword-row">{profile.interests.map((x: string) => <span key={x}>{x}</span>)}</div>}</section>
    <p className="reveal-copy">你们已经用真诚的对话完成了第一次相遇。接下来，可以共同解锁更深的关系洞察。</p>
    {error && <p className="form-error">{error}</p>}<button className="submit-button" disabled={busy} onClick={() => void createReport()}>{busy ? '正在获得对方同意…' : '双方同意，生成合盘报告'}</button><Link className="text-link" to={`/conversations/${JSON.parse(sessionStorage.getItem('fating:conversation') || '{}').id || ''}`}>继续聊天</Link>
  </main></AppShell>
}
