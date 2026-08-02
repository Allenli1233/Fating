import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'

import { createAppRouter } from '../../app/router'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function seedSession() {
  sessionStorage.setItem('fating:token', 'guest-token')
  sessionStorage.setItem('fating:user-id', 'viewer-1')
  sessionStorage.setItem('fating:conversation', JSON.stringify({ id: 'c1', match_id: 'm1' }))
  sessionStorage.setItem(
    'fating:recommendation',
    JSON.stringify({
      match_id: 'm1',
      candidate_id: 'cand-1',
      viewer_day_master: '戊土',
      candidate_day_master: '丙火',
      relationship_type: '相生关系',
    }),
  )
  sessionStorage.setItem(
    'fating:reveal-profile',
    JSON.stringify({ nickname: '林间', city: '成都', interests: ['旅行', '摄影'] }),
  )
}

it('renders the unlocked profile with real data and rich relationship visuals', () => {
  seedSession()
  render(<RouterProvider router={createAppRouter(['/matches/m1/reveal'])} />)

  expect(screen.getByRole('heading', { name: '资料已解锁' })).toBeInTheDocument()
  // 真实 unlocked_profile：昵称 / 城市 / 兴趣
  expect(screen.getByRole('heading', { name: '林间' })).toBeInTheDocument()
  expect(screen.getByText(/成都/)).toBeInTheDocument()
  expect(screen.getByText('旅行')).toBeInTheDocument()
  expect(screen.getByText('摄影')).toBeInTheDocument()
  // 对方五行属性徽标（丙火 → 火）
  expect(screen.getByLabelText('对方五行属性：火')).toHaveTextContent('火')
  // relationshipData 丰富字段：火对应 ENFP 与 86% 契合度
  expect(screen.getByText('ENFP')).toBeInTheDocument()
  expect(screen.getByText('86%')).toBeInTheDocument()
  expect(screen.getByText('温柔契合')).toBeInTheDocument()
  // 双方日主
  expect(screen.getByText('戊土')).toBeInTheDocument()
  expect(screen.getByText('丙火')).toBeInTheDocument()
})

it('creates a synastry report and navigates to the relationship report route', async () => {
  seedSession()
  const fetchSpy = vi.fn((input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/matches/m1/synastry-request')) {
      return Promise.resolve(jsonResponse({ request_id: 'req-1', status: 'pending' }))
    }
    if (url.endsWith('/api/synastry-requests/req-1/demo-accept')) {
      return Promise.resolve(jsonResponse({ status: 'accepted' }))
    }
    if (url.endsWith('/api/matches/m1/relationship-report')) {
      return Promise.resolve(
        jsonResponse({
          report_id: 'rep-1',
          task_type: 'synastry',
          source: 'template',
          content: { relationship_type: '相生关系', keywords: ['滋养支持'], summary: '你们彼此照亮。' },
        }),
      )
    }
    return Promise.resolve(jsonResponse({ detail: 'not found' }, 404))
  })
  vi.stubGlobal('fetch', fetchSpy)
  const user = userEvent.setup()

  render(<RouterProvider router={createAppRouter(['/matches/m1/reveal'])} />)
  await user.click(screen.getByRole('button', { name: '查看关系报告' }))

  // 跳转到关系报告页
  expect(await screen.findByRole('heading', { name: '我们的关系报告' })).toBeInTheDocument()

  const requestCall = fetchSpy.mock.calls.find((call) =>
    String(call[0]).endsWith('/api/matches/m1/synastry-request'),
  )
  expect(requestCall).toBeTruthy()
  expect((requestCall?.[1] as RequestInit).method).toBe('POST')
  expect(new Headers((requestCall?.[1] as RequestInit).headers).get('Authorization')).toBe(
    'Bearer guest-token',
  )

  const acceptCall = fetchSpy.mock.calls.find((call) =>
    String(call[0]).endsWith('/api/synastry-requests/req-1/demo-accept'),
  )
  expect(acceptCall).toBeTruthy()
  expect(JSON.parse(String((acceptCall?.[1] as RequestInit).body))).toEqual({ user_id: 'cand-1' })
})
