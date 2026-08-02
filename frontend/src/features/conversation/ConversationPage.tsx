import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { SafetyMenu } from '../moderation/SafetyMenu'
import {
  messageContribution,
  relationshipModes,
  unlockSteps,
  type ElementName,
} from '../shared/relationshipData'
import { sendMessage } from './api'

type LiveMessage = { from: 'me' | 'them'; text: string }
type NoticeType = 'progress' | 'hint' | 'unlock'
type ThreadItem = { mine: boolean; text: string; user?: boolean }

// 破冰句 + 示例脚本对话都从这一刻算起，仅用于气泡右下角的时间标签（纯视觉，与原型一致）
const START_MINUTES = 16 * 60 + 21
const stamp = (index: number) => {
  const total = START_MINUTES + index
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function ConversationPage() {
  const { conversationId = '' } = useParams()
  const stored = JSON.parse(sessionStorage.getItem('fating:conversation') || '{}')
  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}')

  const [messages, setMessages] = useState<LiveMessage[]>([])
  const [sentTexts, setSentTexts] = useState<string[]>([])
  const [text, setText] = useState('')
  const [count, setCount] = useState(Number(stored.valid_message_count || 0))
  const [stage, setStage] = useState(String(stored.reveal_stage || 'anonymous'))
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ text: string; type: NoticeType } | null>(null)
  const threadRef = useRef<HTMLDivElement>(null)

  // 真实数据：日主/关系类型来自后端推荐；找不到时回退到第一个关系模式仅用于示例脚本
  const viewerMaster = String(recommendation.viewer_day_master || '')
  const candidateMaster = String(recommendation.candidate_day_master || '')
  const relationType = String(recommendation.relationship_type || '')
  const candidateElement = (candidateMaster.slice(-1) || '') as ElementName
  const icebreaker = String(recommendation.icebreaker || '')
  const matchId = String(stored.match_id || recommendation.match_id || '')

  // 丰富视觉内容（示例对话脚本）按对方五行属性从 relationshipData 取，与原型一致
  const mode = useMemo(
    () => relationshipModes.find((item) => item.other === candidateElement) ?? relationshipModes[0],
    [candidateElement],
  )

  const progress = Math.min(Math.max(count, 0), 10)
  const unlocked = stage === 'full_reveal'
  // 昵称在原型里对应 6 分阈值；用真实默契值判断是否已到该视觉解锁点
  const nicknameUnlocked = progress >= unlockSteps[0].threshold
  const peerNickname = candidateElement ? `小${candidateElement}` : '匿名好友'
  const peerAvatarChar = nicknameUnlocked && candidateElement ? candidateElement : '匿'

  const pairLabel = viewerMaster && candidateMaster
    ? `${viewerMaster} × ${candidateMaster}${relationType ? ` · ${relationType}` : ''}`
    : '匿名缘分 · 在线'

  const nextStep = unlockSteps.find((step) => progress < step.threshold)
  const nextLabel = nextStep ? `继续分享，解锁${nextStep.label}` : '已解锁全部资料'

  // 气泡流：破冰句 + relationshipData 示例脚本 + 真实用户消息/机器人回复
  const thread: ThreadItem[] = useMemo(() => {
    const items: ThreadItem[] = []
    if (icebreaker) items.push({ mine: false, text: icebreaker })
    for (const item of mode.chat) items.push({ mine: Boolean(item.mine), text: item.text })
    for (const message of messages) {
      items.push({ mine: message.from === 'me', text: message.text, user: message.from === 'me' })
    }
    return items
  }, [icebreaker, mode, messages])

  const showTime = (index: number) => index === 0 || index % 5 === 0 || index === thread.length - 1

  useEffect(() => {
    const box = threadRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [thread.length, sending, notice, unlocked])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const outgoing = text.trim()
    if (!outgoing) return
    setText('')
    setSending(true)
    setError('')
    setMessages((prev) => [...prev, { from: 'me', text: outgoing }])

    const previousSent = sentTexts
    const localContribution = messageContribution(outgoing, previousSent)
    setSentTexts((prev) => [...prev, outgoing])
    const before = progress

    try {
      // 发送者身份由令牌决定，apiRequest 会自动附带 Authorization
      const result = await sendMessage(conversationId, outgoing)
      setMessages((prev) => [...prev, { from: 'them', text: result.bot_reply }])
      const after = Math.min(Math.max(result.valid_message_count, 0), 10)
      setCount(result.valid_message_count)
      setStage(result.reveal_stage)
      sessionStorage.setItem('fating:reveal-profile', JSON.stringify(result.unlocked_profile || {}))

      // 用真实默契值判断是否跨过某个视觉解锁点，据此给出提示气泡
      const crossed = unlockSteps.find((step) => before < step.threshold && after >= step.threshold)
      if (crossed) {
        setNotice({
          text: `已解锁${crossed.label}${crossed.key === 'nickname' ? `：${peerNickname}` : ''}`,
          type: 'unlock',
        })
      } else if (!result.user_message_valid) {
        setNotice({ text: '重复或寒暄不会增加默契，换个话题聊聊吧', type: 'hint' })
      } else if (after >= 10) {
        setNotice({ text: '已解锁全部资料，随时可以查看对方主页', type: 'progress' })
      } else {
        setNotice({ text: `默契值 +${localContribution || 1}`, type: 'progress' })
      }
    } catch {
      setError('消息发送失败，请重试')
    } finally {
      setSending(false)
    }
  }

  return (
    <AppShell>
      <section className="screen chat-screen">
        <div className="topline chat-topline">
          <Link className="icon-button" to="/discover" aria-label="返回">
            <Icon name="back" />
          </Link>
          <div className="chat-title">
            <h2>{nicknameUnlocked ? peerNickname : '匿名聊天室'}</h2>
            <span>{pairLabel}</span>
          </div>
          <button className="icon-button" type="button" aria-label="更多">
            <Icon name="more" />
          </button>
        </div>

        <div className="unlock-card">
          <div className="unlock-row">
            <span>{nextLabel}</span>
            <b>{progress}<i>/10</i></b>
          </div>
          <div
            className="unlock-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={10}
            aria-valuenow={progress}
            aria-label="资料解锁进度"
          >
            <i className="unlock-fill" style={{ width: `${progress * 10}%` }} />
            {unlockSteps.map((step) => (
              <span
                key={step.key}
                className={`unlock-mark${progress >= step.threshold ? ' is-unlocked' : ''}`}
                style={{ left: `${step.threshold * 10}%` }}
              >
                <i aria-hidden="true" />
                <em>{step.label}</em>
              </span>
            ))}
          </div>
          {unlocked && (
            <Link className="unlock-view" to={`/matches/${matchId}/reveal`}>
              已全部解锁 · 查看对方资料 ›
            </Link>
          )}
        </div>

        <SafetyMenu matchId={matchId} otherUserId={String(recommendation.candidate_id || '')} />

        <div className="chat-messages" ref={threadRef} aria-live="polite">
          <div className="chat-day">今天 {stamp(0)}</div>
          {thread.map((message, index) => (
            message.mine ? (
              <div className="msg mine" key={`${index}-${message.text}`}>
                <div className="msg-body">
                  <div className="bubble mine">{message.text}</div>
                  {showTime(index) && <span className="msg-time">{stamp(index)}</span>}
                </div>
              </div>
            ) : (
              <div className="msg" key={`${index}-${message.text}`}>
                <span className="msg-avatar" aria-hidden="true">{peerAvatarChar}</span>
                <div className="msg-body">
                  <div className="bubble">{message.text}</div>
                  {showTime(index) && <span className="msg-time">{stamp(index)}</span>}
                </div>
              </div>
            )
          ))}
          {notice && (
            <div className={`chat-notice ${notice.type}`} role="status">{notice.text}</div>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>

        <form className="chat-input" onSubmit={submit}>
          <input
            aria-label="输入消息"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="输入消息..."
            enterKeyHint="send"
          />
          <button className="send-button" type="submit" aria-label="发送消息" disabled={sending}>
            <Icon name="send" />
          </button>
        </form>
      </section>
    </AppShell>
  )
}
