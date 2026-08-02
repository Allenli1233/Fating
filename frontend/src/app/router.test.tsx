import { render, screen } from '@testing-library/react'
import { RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { createAppRouter } from './router'

describe('application router', () => {
  it('renders the birth information route', async () => {
    render(<RouterProvider router={createAppRouter(['/onboarding/birth'])} />)

    expect(await screen.findByRole('heading', { name: '输入出生信息' })).toBeInTheDocument()
  })

  it('renders the relationship report route', async () => {
    render(<RouterProvider router={createAppRouter(['/matches/demo-match/report'])} />)

    expect(await screen.findByRole('heading', { name: '我们的关系报告' })).toBeInTheDocument()
  })
})
