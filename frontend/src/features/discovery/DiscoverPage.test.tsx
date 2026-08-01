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
    const fetchSpy = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        match_id: 'match-1', candidate_id: 'candidate-1', anonymous_avatar_key: 'orbit',
        viewer_day_master: '甲木', candidate_day_master: '丙火', relationship_type: '相生',
        directional_relation: '木生火', keywords: ['彼此推动', '灵感共振', '保持边界'],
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
    expect(await screen.findByText('木生火')).toBeInTheDocument()
    expect(screen.getByText('你们的能量容易形成自然的推动感。')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '开始匿名聊天' }))

    expect(await screen.findByRole('heading', { name: '默契聊天' })).toBeInTheDocument()
    expect(fetchSpy.mock.calls[0]?.[0]).toContain('/api/recommendations/next?user_id=viewer-1')
    expect(fetchSpy.mock.calls[1]?.[0]).toContain('/api/matches/match-1/conversation')
  })
})
