import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SafetyMenu } from './SafetyMenu'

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

describe('SafetyMenu', () => {
  it('submits a report with a reason', async () => {
    const fetchSpy = vi.fn(() => Promise.resolve(jsonResponse({ status: 'received' })))
    vi.stubGlobal('fetch', fetchSpy)
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <SafetyMenu matchId="m1" otherUserId="u2" />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: '安全选项' }))
    await user.click(screen.getByRole('button', { name: '举报对方' }))
    await user.type(screen.getByLabelText('举报原因'), '发送了骚扰信息')
    await user.click(screen.getByRole('button', { name: '提交举报' }))

    expect(await screen.findByText('举报已提交，我们会尽快处理')).toBeInTheDocument()
    const call = fetchSpy.mock.calls.find((entry) => String(entry[0]).endsWith('/api/users/u2/report'))
    expect(call).toBeTruthy()
    expect(JSON.parse(String((call?.[1] as RequestInit).body))).toEqual({ reason: '发送了骚扰信息' })
  })
})
