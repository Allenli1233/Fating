import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { createAppRouter } from '../../app/router'

afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear() })

it('sends messages and opens reveal when the profile unlocks', async () => {
  sessionStorage.setItem('fating:user-id', 'viewer-1')
  sessionStorage.setItem('fating:token', 'guest-token')
  sessionStorage.setItem('fating:conversation', JSON.stringify({ id: 'c1', match_id: 'm1', valid_message_count: 8, reveal_stage: 'anonymous' }))
  sessionStorage.setItem('fating:recommendation', JSON.stringify({ match_id: 'm1', icebreaker: '聊聊最近的惊喜？' }))
  const fetchSpy = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    conversation_id: 'c1', user_message_valid: true, bot_reply: '我也很喜欢这种感觉。', typing_delay_ms: 0,
    valid_message_count: 10, reveal_stage: 'full_reveal', unlocked_profile: { nickname: '林间', city: '成都' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
  vi.stubGlobal('fetch', fetchSpy)
  const user = userEvent.setup()
  render(<RouterProvider router={createAppRouter(['/conversations/c1'])} />)
  await user.type(screen.getByLabelText('输入消息'), '最近一次惊喜是遇见很好的天气')
  await user.click(screen.getByRole('button', { name: '发送消息' }))
  expect(await screen.findByText('我也很喜欢这种感觉。')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /查看对方资料/ })).toHaveAttribute('href', '/matches/m1/reveal')
  // 发消息不再携带 sender_id，身份改由 Authorization 决定
  const sent = fetchSpy.mock.calls[0]?.[1] as RequestInit
  const sentBody = JSON.parse(String(sent.body))
  expect(sentBody).toEqual({ text: '最近一次惊喜是遇见很好的天气' })
  expect(new Headers(sent.headers).get('Authorization')).toBe('Bearer guest-token')
})
