import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../../lib/api'
import { blockUser, endMatch, reportUser } from './api'

interface SafetyMenuProps {
  matchId: string
  otherUserId: string
}

type Feedback = { tone: 'ok' | 'error'; text: string }

export function SafetyMenu({ matchId, otherUserId }: SafetyMenuProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  function fail(caught: unknown, fallback: string) {
    setFeedback({ tone: 'error', text: caught instanceof ApiError ? caught.message : fallback })
  }

  async function handleEnd() {
    if (!matchId) return
    setBusy(true)
    setFeedback(null)
    try {
      await endMatch(matchId)
      setFeedback({ tone: 'ok', text: '已结束这段匹配' })
      navigate('/discover')
    } catch (caught) {
      fail(caught, '结束匹配失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  async function handleBlock() {
    if (!otherUserId) {
      setFeedback({ tone: 'error', text: '暂时无法定位对方身份' })
      return
    }
    setBusy(true)
    setFeedback(null)
    try {
      await blockUser(otherUserId)
      setFeedback({ tone: 'ok', text: '已拉黑对方' })
      navigate('/discover')
    } catch (caught) {
      fail(caught, '拉黑失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  async function handleReportSubmit() {
    if (!otherUserId) {
      setFeedback({ tone: 'error', text: '暂时无法定位对方身份' })
      return
    }
    const trimmed = reason.trim()
    if (!trimmed) {
      setFeedback({ tone: 'error', text: '请先填写举报原因' })
      return
    }
    setBusy(true)
    setFeedback(null)
    try {
      await reportUser(otherUserId, trimmed)
      setFeedback({ tone: 'ok', text: '举报已提交，我们会尽快处理' })
      setReporting(false)
      setReason('')
    } catch (caught) {
      fail(caught, '举报失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="safety-menu">
      <button
        className="text-link safety-menu__toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? '收起安全选项' : '安全选项'}
      </button>

      {open && (
        <div className="safety-menu__panel">
          {feedback && (
            <p className={feedback.tone === 'error' ? 'form-error' : 'safety-menu__ok'} role="alert">
              {feedback.text}
            </p>
          )}

          {!reporting ? (
            <div className="safety-menu__actions">
              <button className="action secondary" type="button" disabled={busy} onClick={() => void handleEnd()}>
                结束匹配
              </button>
              <button className="action secondary" type="button" disabled={busy} onClick={() => void handleBlock()}>
                拉黑对方
              </button>
              <button className="action secondary" type="button" disabled={busy} onClick={() => { setReporting(true); setFeedback(null) }}>
                举报对方
              </button>
            </div>
          ) : (
            <div className="safety-menu__report">
              <label className="safety-menu__label" htmlFor="safety-report-reason">举报原因</label>
              <textarea
                id="safety-report-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="请描述遇到的问题…"
                rows={3}
              />
              <div className="safety-menu__actions">
                <button className="action secondary" type="button" disabled={busy} onClick={() => { setReporting(false); setReason('') }}>
                  取消
                </button>
                <button className="action" type="button" disabled={busy} onClick={() => void handleReportSubmit()}>
                  {busy ? '正在提交…' : '提交举报'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
