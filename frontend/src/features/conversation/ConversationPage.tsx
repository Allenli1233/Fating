import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { SafetyMenu } from '../moderation/SafetyMenu'
import { sendMessage } from './api'

type ChatMessage = { from: 'me' | 'them'; text: string }

export function ConversationPage() {
  const { conversationId = '' } = useParams()
  const stored = JSON.parse(sessionStorage.getItem('fating:conversation') || '{}')
  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [count, setCount] = useState(Number(stored.valid_message_count || 0))
  const [stage, setStage] = useState(String(stored.reveal_stage || 'anonymous'))
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const threadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = threadRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, sending, stage])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const outgoing = text.trim()
    if (!outgoing) return
    setText(''); setSending(true); setError(''); setMessages((m) => [...m, { from: 'me', text: outgoing }])
    try {
      // 发送者身份由令牌决定，apiRequest 会自动附带 Authorization
      const progress = await sendMessage(conversationId, outgoing)
      setMessages((m) => [...m, { from: 'them', text: progress.bot_reply }])
      setCount(progress.valid_message_count); setStage(progress.reveal_stage)
      sessionStorage.setItem('fating:reveal-profile', JSON.stringify(progress.unlocked_profile || {}))
    } catch { setError('消息发送失败，请重试') } finally { setSending(false) }
  }

  const unlocked = stage === 'full_reveal'
  const progress = Math.min(Math.max(count, 0), 10)
  const pairLabel = recommendation.viewer_day_master && recommendation.candidate_day_master
    ? `${recommendation.viewer_day_master} × ${recommendation.candidate_day_master}${recommendation.relationship_type ? ` · ${recommendation.relationship_type}` : ''}`
    : '匿名缘分 · 在线'
  const progressHint = unlocked
    ? '你们已建立足够默契，可以揭晓彼此'
    : `再聊 ${Math.max(10 - progress, 0)} 条有效消息，即可揭晓彼此`

  return (
    <AppShell>
      <main className="chat-screen">
        <header className="chat-topline">
          <Link className="icon-button" to="/discover" aria-label="返回今日推荐">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <div className="chat-title">
            <h1>默契聊天</h1>
            <span>{pairLabel}</span>
          </div>
          <span className="chat-count">{progress}<i>/10</i></span>
        </header>

        <div className="chat-progress">
          <div className="chat-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={10} aria-valuenow={progress} aria-label="默契解锁进度">
            <i style={{ width: `${progress * 10}%` }} />
          </div>
          <p>{progressHint}</p>
        </div>

        <SafetyMenu matchId={String(stored.match_id || recommendation.match_id || '')} otherUserId={String(recommendation.candidate_id || '')} />

        <div className="chat-messages" ref={threadRef} aria-live="polite">
          <div className="chat-day">今天</div>
          <div className="chat-system">聊满 10 条有效消息，即可揭晓彼此</div>
          {recommendation.icebreaker && (
            <div className="icebreaker-card"><span>破冰灵感</span>{recommendation.icebreaker}</div>
          )}
          {messages.map((message, index) => (
            message.from === 'me' ? (
              <div className="msg mine" key={`${message.from}-${index}`}>
                <div className="msg-body"><div className="bubble mine">{message.text}</div></div>
              </div>
            ) : (
              <div className="msg" key={`${message.from}-${index}`}>
                <span className="msg-avatar" aria-hidden="true">匿</span>
                <div className="msg-body"><div className="bubble">{message.text}</div></div>
              </div>
            )
          ))}
          {sending && <p className="typing">对方正在输入…</p>}
          {unlocked && (
            <div className="unlock-banner">
              <strong>你们已经建立了足够的默契</strong>
              <Link to={`/matches/${stored.match_id}/reveal`}>揭晓彼此</Link>
            </div>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>

        <form className="chat-input" onSubmit={submit}>
          <input aria-label="输入消息" value={text} onChange={(e) => setText(e.target.value)} placeholder="说点真诚的话…" enterKeyHint="send" />
          <button className="send-button" type="submit" aria-label="发送" disabled={sending}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4 20-7Z" /><path d="M22 2 11 13" /></svg>
          </button>
        </form>
      </main>
    </AppShell>
  )
}
