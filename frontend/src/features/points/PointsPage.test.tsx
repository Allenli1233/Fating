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

describe('PointsPage', () => {
  it('shows the balance and redeems a package', async () => {
    sessionStorage.setItem('fating:token', 'guest-token')
    const fetchSpy = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/points/balance')) return Promise.resolve(jsonResponse({ balance: 12 }))
      if (url.endsWith('/api/points/redeem')) {
        return Promise.resolve(jsonResponse({ balance: 15, redeemed: 3, package: 'triple' }))
      }
      return Promise.resolve(jsonResponse({ detail: 'not found' }, 404))
    })
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()

    render(<RouterProvider router={createAppRouter(['/points'])} />)

    expect(await screen.findByRole('heading', { name: '我的积分' })).toBeInTheDocument()
    expect(await screen.findByText('12')).toBeInTheDocument()

    const buttons = await screen.findAllByRole('button', { name: '立即兑换' })
    await user.click(buttons[1])

    expect(await screen.findByText('兑换成功，获得 3 次体验')).toBeInTheDocument()
    const redeemCall = fetchSpy.mock.calls.find((call) => String(call[0]).endsWith('/api/points/redeem'))
    expect(JSON.parse(String((redeemCall?.[1] as RequestInit).body))).toEqual({ package: 'triple' })
  })
})
