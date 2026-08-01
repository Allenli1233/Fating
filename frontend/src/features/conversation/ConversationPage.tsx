import { type FormEvent, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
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

  async function submit(event: FormEvent) {
    event.preventDefault()
    const senderId = sessionStorage.getItem('fating:user-id')
    const outgoing = text.trim()
    if (!senderId || !outgoing) return
    setText(''); setSending(true); setError(''); setMessages((m) => [...m, { from: 'me', text: outgoing }])
    try {
      const progress = await sendMessage(conversationId, senderId, outgoing)
      setMessages((m) => [...m, { from: 'them', text: progress.bot_reply }])
      setCount(progress.valid_message_count); setStage(progress.reveal_stage)
      sessionStorage.setItem('fating:reveal-profile', JSON.stringify(progress.unlocked_profile || {}))
    } catch { setError('消息发送失败，请重试') } finally { setSending(false) }
  }

  const unlocked = stage === 'full_reveal'
  return <AppShell><main className="chat-page">
    <header className="chat-header"><Link to="/discover">←</Link><div><h1>默契聊天</h1><span>匿名缘分 · 在线</span></div><span>{count}/10</span></header>
    <div className="reveal-progress"><span style={{ width: `${Math.min(count * 10, 100)}%` }} /></div>
    <section className="chat-thread" aria-live="polite">
      <div className="chat-system">聊满 10 条有效消息，即可揭晓彼此</div>
      {recommendation.icebreaker && <div className="icebreaker-card"><span>破冰灵感</span>{recommendation.icebreaker}</div>}
      {messages.map((message, index) => <p className={`bubble bubble--${message.from}`} key={`${message.from}-${index}`}>{message.text}</p>)}
      {sending && <p className="typing">对方正在输入…</p>}
      {unlocked && <div className="unlock-banner"><strong>你们已经建立了足够的默契</strong><Link to={`/matches/${stored.match_id}/reveal`}>揭晓彼此</Link></div>}
    </section>
    {error && <p className="form-error">{error}</p>}
    <form className="chat-composer" onSubmit={submit}><input aria-label="输入消息" value={text} onChange={(e) => setText(e.target.value)} placeholder="说点真诚的话…" /><button type="submit" disabled={sending}>发送</button></form>
  </main></AppShell>
}
