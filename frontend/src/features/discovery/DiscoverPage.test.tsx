import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAppRouter } from '../../app/router'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

describe('DiscoverPage', () => {
  it('loads a recommendation and starts its conversation', async () => {
    sessionStorage.setItem('fating:user-id', 'viewer-1')
    sessionStorage.setItem('fating:token', 'guest-token')
    const fetchSpy = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        match_id: 'match-1', candidate_id: 'candidate-1', anonymous_avatar_key: 'orbit',
        viewer_day_master: '甲木', candidate_day_master: '丙火', relationship_type: '相生',
        directional_relation: 'i_generate', keywords: ['彼此推动', '灵感共振', '保持边界'],
        reason: '你们的能量容易形成自然的推动感。', icebreaker: '最近什么事情让你觉得很有能量？',
        remaining_daily_opportunities: 9,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'conversation-1', match_id: 'match-1', valid_message_count: 0, reveal_stage: 'anonymous',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()

    render(<RouterProvider router={createAppRouter(['/discover'])} />)

    expect(await screen.findByRole('heading', { name: '今日推荐' })).toBeInTheDocument()
    expect(await screen.findByText('你滋养TA')).toBeInTheDocument()
    expect(screen.getByText('你们的能量容易形成自然的推动感。')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '开始匿名聊天' }))

    expect(await screen.findByRole('heading', { name: '默契聊天' })).toBeInTheDocument()
    // 推荐请求不再携带 user_id 查询参数，身份改由 Authorization 决定
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('http://127.0.0.1:8000/api/recommendations/next')
    expect(new Headers((fetchSpy.mock.calls[0]?.[1] as RequestInit).headers).get('Authorization')).toBe('Bearer guest-token')
    expect(fetchSpy.mock.calls[1]?.[0]).toContain('/api/matches/match-1/conversation')
  })
})
