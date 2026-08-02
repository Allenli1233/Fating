import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { TOKEN_STORAGE_KEY } from '../../lib/api'
import {
  peerProfiles,
  relationshipModes,
  selfElement,
  type ElementName,
} from '../shared/relationshipData'
import { acceptDemoSynastry, requestSynastry } from './api'

const ELEMENTS: ElementName[] = ['木', '火', '土', '金', '水']

export function RevealPage() {
  const { matchId = '' } = useParams()
  const navigate = useNavigate()

  // 数据流保持不变：解锁资料 / 推荐 / 会话 均从 sessionStorage 读取
  const profile = JSON.parse(sessionStorage.getItem('fating:reveal-profile') || '{}')
  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}')
  const conversation = JSON.parse(sessionStorage.getItem('fating:conversation') || '{}')

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // 「查看关系报告」：发起合盘请求 + demo 同意，然后跳到关系报告路由
  async function createReport() {
    // 发起方身份由令牌决定；仅校验会话是否仍有效
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return
    setBusy(true)
    setError('')
    try {
      const request = await requestSynastry(matchId)
      await acceptDemoSynastry(request.request_id, String(recommendation.candidate_id || ''))
      navigate(`/matches/${matchId}/report`)
    } catch {
      setError('合盘邀请暂时失败，请重试')
      setBusy(false)
    }
  }

  // 真实值优先：昵称 / 城市 / 兴趣 来自后端 unlocked_profile
  const viewerMaster = String(recommendation.viewer_day_master || `戊${selfElement}`)
  const candidateMaster = String(recommendation.candidate_day_master || '对方')
  const candidateElement = (candidateMaster.slice(-1) || '木') as string
  const peerElement: ElementName = ELEMENTS.includes(candidateElement as ElementName)
    ? (candidateElement as ElementName)
    : '木'
  // 后端不提供的丰富视觉字段（mbti/bio/recent/want/契合度）按对方五行取
  const peer = peerProfiles[peerElement]
  const mode = relationshipModes.find((item) => item.other === peerElement) ?? relationshipModes[0]

  const nickname = String(profile.nickname || candidateMaster)
  const city = String(profile.city || '城市暂未公开')
  const interests: string[] = Array.isArray(profile.interests) ? profile.interests : []
  const chips = interests.length > 0 ? interests : peer.chips
  const relationLabel = `${String(recommendation.relationship_type || mode.relation)} · ${mode.flow}`
  const conversationHref = `/conversations/${conversation.id || ''}`

  return (
    <AppShell>
      <section className="screen profile-card profile-screen scroll">
        <div className="topline">
          <Link className="icon-button" to={conversationHref} aria-label="返回聊天">
            <Icon name="back" />
          </Link>
          <span />
          <button className="icon-button" type="button" aria-label="分享">
            <Icon name="share" />
          </button>
        </div>

        <h2>资料已解锁</h2>
        <p className="subtle">聊出来的默契，让你们看见了彼此</p>

        <div className="avatar-shell">
          <span className="avatar-clip">
            <img className="avatar" src="/assets/profile-new.png" alt={`${nickname}头像`} />
          </span>
          <span className="element-badge" aria-label={`对方五行属性：${peerElement}`}>
            {peerElement}
          </span>
        </div>

        <h1>{nickname}</h1>
        <div className="profile-meta">
          ♀ &nbsp; 24 &nbsp;·&nbsp; {city} &nbsp;·&nbsp; 日主{candidateMaster}
        </div>

        <div className="chips">
          <span className="pill accent">{peer.mbti}</span>
          {chips.map((chip) => (
            <span className="pill" key={chip}>{chip}</span>
          ))}
        </div>

        <section className="fit-card" aria-label="你们的契合度">
          <div className="fit-pair">
            <b>{viewerMaster}</b>
            <i />
            <em>{relationLabel}</em>
            <i />
            <b>{candidateMaster}</b>
          </div>
          <div className="fit-score">
            <strong>{mode.score}%</strong>
            <span>{mode.scoreLabel}</span>
          </div>
          <p>{mode.scoreSummary}</p>
        </section>

        <div className="bio">
          <h3>关于她</h3>
          {/* bio 含 <br>，原型用 innerHTML 渲染 */}
          <p dangerouslySetInnerHTML={{ __html: peer.bio }} />
        </div>

        <div className="profile-facts">
          <div><span>最近在</span><strong>{peer.recent}</strong></div>
          <div><span>希望遇到</span><strong>{peer.want}</strong></div>
          <div><span>相处节奏</span><strong>{mode.pace} · {mode.reminder}</strong></div>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="profile-actions">
          <button
            className="action secondary"
            type="button"
            onClick={() => navigate(conversationHref)}
          >
            返回聊天
          </button>
          <button
            className="action"
            type="button"
            disabled={busy}
            onClick={() => void createReport()}
          >
            {busy ? '正在生成…' : '查看关系报告'}
          </button>
        </div>
      </section>
    </AppShell>
  )
}
