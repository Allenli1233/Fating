import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { createAppRouter } from '../../app/router'

describe('LandingPage', () => {
  it('starts the birth-profile journey', async () => {
    const user = userEvent.setup()
    render(<RouterProvider router={createAppRouter(['/'])} />)

    expect(screen.getByRole('heading', { name: 'FIND YOUR FATE' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: '开始探索' }))

    expect(await screen.findByRole('heading', { name: '输入出生信息' })).toBeInTheDocument()
  })
})
