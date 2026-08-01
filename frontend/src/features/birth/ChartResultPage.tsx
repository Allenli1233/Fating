import { Link } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import type { ChartResult } from './types'

const pillarLabels = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' } as const

export function ChartResultPage() {
  const stored = sessionStorage.getItem('fating:chart')
  const chart = stored ? (JSON.parse(stored) as ChartResult) : null

  if (!chart) {
    return (
      <AppShell>
        <main className="route-screen">
          <span className="route-screen__eyebrow">FATING · 五行有缘</span>
          <h1>还没有命盘结果</h1>
          <Link className="text-link" to="/onboarding/birth">返回填写出生信息 →</Link>
        </main>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <main className="chart-page">
        <header className="flow-header">
          <Link className="back-link" to="/onboarding/birth" aria-label="返回出生信息">←</Link>
          <span className="flow-step">命盘已生成</span>
        </header>

        <section className="chart-hero">
          <span className="section-kicker">你的五行人格</span>
          <h1>{chart.personality.name}</h1>
          <p>{chart.personality.summary}</p>
        </section>

        <section className="pillar-grid" aria-label="四柱命盘">
          {(Object.keys(pillarLabels) as Array<keyof typeof pillarLabels>).map((key) => (
            <div className="pillar" key={key}>
              <small>{pillarLabels[key]}</small>
              <strong>{chart.four_pillars[key]}</strong>
            </div>
          ))}
        </section>

        <section className="day-master-card">
          <div>
            <span>日主</span>
            <strong>{chart.day_master}</strong>
          </div>
          <p>{chart.yin_yang === 'yin' ? '阴' : '阳'} · {chart.strength_type === 'strong' ? '身强' : '身弱'}</p>
        </section>

        <Link className="primary-button" to="/preferences">
          <span>选择相处模式</span>
          <span className="primary-button__arrow" aria-hidden="true">→</span>
        </Link>
      </main>
    </AppShell>
  )
}
