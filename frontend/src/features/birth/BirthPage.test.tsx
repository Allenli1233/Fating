import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAppRouter } from '../../app/router'

const chartResponse = {
  resolved_local_time: '1998-04-16T14:30:00',
  true_solar_time: '1998-04-16T14:18:00',
  time_accuracy: 'exact',
  four_pillars: { year: '戊寅', month: '丙辰', day: '癸巳', hour: '己未' },
  day_master: '癸',
  day_element: 'water',
  yin_yang: 'yin',
  five_elements: { wood: 1, fire: 2, earth: 3, metal: 0, water: 2 },
  strength_type: 'weak',
  personality: { code: 'water-weak', name: '晨露癸水', summary: '细腻而敏锐。' },
  calculation_version: 'hackathon-v1',
}

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

describe('BirthPage', () => {
  it('submits birth information and opens the chart result', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user_id: 'viewer-1', token: 'guest-token' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(chartResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()
    render(<RouterProvider router={createAppRouter(['/onboarding/birth'])} />)

    // 日期通过弹层选择：打开 → 改值 → 确定
    await user.click(screen.getByRole('button', { name: /选择出生日期/ }))
    fireEvent.change(screen.getByLabelText('出生日期'), { target: { value: '1998-04-16' } })
    await user.click(screen.getByRole('button', { name: '确定' }))

    // 时间通过弹层选择
    await user.click(screen.getByRole('button', { name: /选择出生时间/ }))
    fireEvent.change(screen.getByLabelText('出生时间'), { target: { value: '14:30' } })
    await user.click(screen.getByRole('button', { name: '确定' }))

    // 城市通过可搜索弹层选择
    await user.click(screen.getByRole('button', { name: /选择出生城市/ }))
    await user.click(screen.getByRole('option', { name: '北京市' }))

    await user.click(screen.getByRole('radio', { name: '女' }))
    await user.click(screen.getByRole('button', { name: '生成我的五行人格卡' }))

    expect(await screen.findByRole('heading', { name: '晨露癸水' })).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
    // 流程起点先取访客会话，再排盘
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('http://127.0.0.1:8000/api/auth/guest')
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('http://127.0.0.1:8000/api/onboarding/birth-profile')
    // 令牌应写入 sessionStorage，并被排盘请求带上
    expect(sessionStorage.getItem('fating:token')).toBe('guest-token')
    expect(sessionStorage.getItem('fating:user-id')).toBe('viewer-1')
    const birthHeaders = new Headers((fetchSpy.mock.calls[1]?.[1] as RequestInit).headers)
    expect(birthHeaders.get('Authorization')).toBe('Bearer guest-token')
  })
})
