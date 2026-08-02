import { render, screen } from '@testing-library/react'
import { RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'

import { createAppRouter } from '../../app/router'

const chart = {
  resolved_local_time: '1998-05-20T14:30:00',
  true_solar_time: '1998-05-20T14:18:00',
  time_accuracy: 'exact',
  four_pillars: { year: '戊寅', month: '丁巳', day: '戊午', hour: '己未' },
  day_master: '戊',
  day_element: 'earth',
  yin_yang: 'yang',
  five_elements: { wood: 2, fire: 3, earth: 8, metal: 3, water: 4 },
  strength_type: 'strong',
  personality: {
    code: 'earth-strong',
    name: '高山戊土',
    summary: '沉稳可靠、有担当，倾向于用踏实的行动为关系兜底。',
    relationship_energy: '适合探索看重承诺、愿意共建长期的关系。',
    communication_tip: '别只用行动表达，偶尔也把心里的感受说出来。',
  },
  calculation_version: 'hackathon-v1',
}

function renderResult() {
  sessionStorage.setItem('fating:chart', JSON.stringify(chart))
  render(<RouterProvider router={createAppRouter(['/onboarding/result'])} />)
}

afterEach(() => {
  sessionStorage.clear()
})

describe('ChartResultPage', () => {
  it('renders the personality name as a heading from the real chart', async () => {
    renderResult()
    expect(await screen.findByRole('heading', { name: '高山戊土' })).toBeInTheDocument()
    // 日主大字与阴阳/身强来自真实命盘
    expect(screen.getByText('身强')).toBeInTheDocument()
    expect(screen.getByText('阳土')).toBeInTheDocument()
  })

  it('renders the five-element distribution as percentages', () => {
    renderResult()
    // earth = 8 / (2+3+8+3+4=20) = 40%
    expect(screen.getByText('40%')).toBeInTheDocument()
    // wood = 2 / 20 = 10%
    expect(screen.getByText('10%')).toBeInTheDocument()
  })

  it('wires personality summary, relationship energy and communication tip', () => {
    renderResult()
    expect(screen.getByText(chart.personality.summary)).toBeInTheDocument()
    expect(screen.getByText(chart.personality.relationship_energy)).toBeInTheDocument()
    expect(screen.getByText(chart.personality.communication_tip)).toBeInTheDocument()
  })

  it('offers the match action leading to preferences', () => {
    renderResult()
    expect(screen.getByRole('button', { name: '寻找与我合拍的人' })).toBeInTheDocument()
  })

  it('shows an empty state when no chart is stored', async () => {
    render(<RouterProvider router={createAppRouter(['/onboarding/result'])} />)
    expect(await screen.findByRole('heading', { name: '还没有命盘结果' })).toBeInTheDocument()
  })
})
