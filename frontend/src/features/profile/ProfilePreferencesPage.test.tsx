import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAppRouter } from '../../app/router'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

describe('ProfilePreferencesPage', () => {
  it('persists the chosen relationship mode then enters discovery', async () => {
    sessionStorage.setItem('fating:user-id', 'viewer-1')
    sessionStorage.setItem('fating:token', 'guest-token')
    sessionStorage.setItem('fating:birth-date', '1998-05-20')
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          user_id: 'viewer-1',
          nickname: '体验者',
          completion_score: 60,
          points_balance: 5,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()
    render(<RouterProvider router={createAppRouter(['/preferences'])} />)

    expect(screen.getByRole('heading', { name: '选择相处模式' })).toBeInTheDocument()

    // 选中某个相处模式即持久化并进入今日推荐（复刻原型 screen3）
    await user.click(screen.getByRole('button', { name: '同频共鸣，偏好同类共鸣，节奏接近' }))

    expect(await screen.findByRole('heading', { name: '今日推荐' })).toBeInTheDocument()
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('http://127.0.0.1:8000/api/profile/viewer-1')

    const requestInit = fetchSpy.mock.calls[0]?.[1] as RequestInit | undefined
    expect(requestInit?.method).toBe('PUT')
    const requestBody = JSON.parse(String(requestInit?.body))
    expect(requestBody.relationship_mode).toBe('resonance')
    expect(requestBody.nickname).toBe('体验者')
    expect(requestBody.relationship_goal).toBe('friends')
    expect(requestBody.interests).toEqual([])
  })
})
