import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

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

const freeReport = {
  report_id: 'r-free',
  task_type: 'personality_report',
  source: 'template',
  content: {
    personality_name: '沉稳的水木人',
    summary: '你重视关系中的真实回应。',
    strengths: ['重视承诺', '愿意成长'],
    communication_tip: '先描述感受，再邀请对方表达。',
    disclaimer: '仅用于文化体验。',
  },
}

describe('PersonalReportPage', () => {
  it('renders the free personal report and locked paid cards', async () => {
    sessionStorage.setItem('fating:token', 'guest-token')
    const fetchSpy = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/reports/personal/free')) return Promise.resolve(jsonResponse(freeReport))
      // 付费报告未解锁 → 402
      return Promise.resolve(jsonResponse({ detail: 'demo payment is required' }, 402))
    })
    vi.stubGlobal('fetch', fetchSpy)

    render(<RouterProvider router={createAppRouter(['/report/personal'])} />)

    expect(await screen.findByRole('heading', { name: '我的五行报告' })).toBeInTheDocument()
    expect(await screen.findByText('你重视关系中的真实回应。')).toBeInTheDocument()
    expect(screen.getByText('沉稳的水木人')).toBeInTheDocument()
    // 锁定卡展示价格解锁按钮（事业/财运同价 ¥19.90）
    expect((await screen.findAllByRole('button', { name: /模拟支付 ¥19.90 解锁/ }))).toHaveLength(2)
    expect(screen.getByRole('button', { name: /模拟支付 ¥29.90 解锁/ })).toBeInTheDocument()
  })

  it('unlocks a paid report through demo payment', async () => {
    sessionStorage.setItem('fating:token', 'guest-token')
    const unlocked = {
      report_id: 'r-career',
      task_type: 'career_report',
      source: 'template',
      content: { title: '事业方向深度分析', summary: '你适合目标清晰的工作。', suggestions: ['建立小目标'] },
    }
    let careerPaid = false
    const fetchSpy = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/api/reports/personal/free')) return Promise.resolve(jsonResponse(freeReport))
      if (url.endsWith('/api/demo-payments')) {
        careerPaid = true
        return Promise.resolve(jsonResponse({ payment_id: 'p1', status: 'success', is_demo: true }))
      }
      if (url.endsWith('/api/reports/personal/career_report')) {
        return careerPaid
          ? Promise.resolve(jsonResponse(unlocked))
          : Promise.resolve(jsonResponse({ detail: 'demo payment is required' }, 402))
      }
      void init
      return Promise.resolve(jsonResponse({ detail: 'demo payment is required' }, 402))
    })
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()

    render(<RouterProvider router={createAppRouter(['/report/personal'])} />)

    // 事业报告排在首位，取第一个 ¥19.90 解锁按钮
    const unlockButton = (await screen.findAllByRole('button', { name: /模拟支付 ¥19.90 解锁/ }))[0]
    await user.click(unlockButton)

    expect(await screen.findByText('你适合目标清晰的工作。')).toBeInTheDocument()
    const paymentCall = fetchSpy.mock.calls.find((call) => String(call[0]).endsWith('/api/demo-payments'))
    expect(paymentCall).toBeTruthy()
    expect(JSON.parse(String((paymentCall?.[1] as RequestInit).body))).toEqual({
      report_type: 'career_report',
      display_price_cents: 1990,
    })
  })
})
