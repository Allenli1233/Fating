import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAppRouter } from '../../app/router'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

describe('ProfilePreferencesPage', () => {
  it('saves profile and matching preferences before discovery', async () => {
    sessionStorage.setItem('fating:user-id', 'viewer-1')
    sessionStorage.setItem('fating:token', 'guest-token')
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          user_id: 'viewer-1',
          nickname: '星野',
          completion_score: 60,
          points_balance: 5,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()
    render(<RouterProvider router={createAppRouter(['/preferences'])} />)

    await user.clear(screen.getByLabelText('昵称'))
    await user.type(screen.getByLabelText('昵称'), '星野')
    fireEvent.change(screen.getByLabelText('年龄'), { target: { value: '27' } })
    await user.selectOptions(screen.getByLabelText('所在城市'), '上海市')
    await user.click(screen.getByRole('checkbox', { name: '电影' }))
    await user.click(screen.getByRole('checkbox', { name: '徒步' }))
    await user.click(screen.getByRole('checkbox', { name: '咖啡' }))
    await user.click(screen.getByRole('radio', { name: '谈恋爱' }))
    await user.click(screen.getByRole('radio', { name: '同频共鸣' }))
    await user.click(screen.getByRole('button', { name: '保存并查看推荐' }))

    expect(await screen.findByRole('heading', { name: '今日推荐' })).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('http://127.0.0.1:8000/api/profile/viewer-1')
  })
})
