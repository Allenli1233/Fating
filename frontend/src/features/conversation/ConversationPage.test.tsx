import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { createAppRouter } from '../../app/router'

afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear() })

it('sends messages and opens reveal when the profile unlocks', async () => {
  sessionStorage.setItem('fating:user-id', 'viewer-1')
  sessionStorage.setItem('fating:conversation', JSON.stringify({ id: 'c1', match_id: 'm1', valid_message_count: 8, reveal_stage: 'anonymous' }))
  sessionStorage.setItem('fating:recommendation', JSON.stringify({ match_id: 'm1', icebreaker: '聊聊最近的惊喜？' }))
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
    conversation_id: 'c1', user_message_valid: true, bot_reply: '我也很喜欢这种感觉。', typing_delay_ms: 0,
    valid_message_count: 10, reveal_stage: 'full_reveal', unlocked_profile: { nickname: '林间', city: '成都' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })))
  const user = userEvent.setup()
  render(<RouterProvider router={createAppRouter(['/conversations/c1'])} />)
  await user.type(screen.getByLabelText('输入消息'), '最近一次惊喜是遇见很好的天气')
  await user.click(screen.getByRole('button', { name: '发送' }))
  expect(await screen.findByText('我也很喜欢这种感觉。')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '揭晓彼此' })).toHaveAttribute('href', '/matches/m1/reveal')
})
