import { Link } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import type { ChartResult } from './types'

const pillarLabels = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' } as const

const elementCn: Record<string, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
}

const distributionOrder: Array<{ key: keyof ChartResult['five_elements']; label: string }> = [
  { key: 'wood', label: '木' },
  { key: 'fire', label: '火' },
  { key: 'earth', label: '土' },
  { key: 'metal', label: '金' },
  { key: 'water', label: '水' },
]

export function ChartResultPage() {
  const stored = sessionStorage.getItem('fating:chart')
  const chart = stored ? (JSON.parse(stored) as ChartResult) : null

  if (!chart) {
    return (
      <AppShell>
        <main className="route-screen">
          <span className="route-screen__eyebrow">FATING · 五行有缘</span>
          <h1>还没有命盘结果</h1>
          <Link className="text-link" to="/onboarding/birth">
            返回填写出生信息 →
          </Link>
        </main>
      </AppShell>
    )
  }

  const dayElement = elementCn[chart.day_element] ?? ''
  const total = distributionOrder.reduce((sum, item) => sum + chart.five_elements[item.key], 0)
  const strengthLabel = chart.strength_type === 'strong' ? '身强' : '身弱'
  const yinYangLabel = chart.yin_yang === 'yin' ? '阴' : '阳'

  return (
    <AppShell>
      <main className="chart-page">
        <header className="flow-header">
          <Link className="back-link" to="/onboarding/birth" aria-label="返回出生信息">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <span className="flow-step">命盘已生成</span>
        </header>

        <section className="chart-hero">
          <span className="section-kicker">我的五行报告</span>
          <div className="chart-identity">
            <h1 aria-label={chart.personality.name}>
              {chart.day_master}
              {dayElement}
            </h1>
            <p className="chart-identity__name">{chart.personality.name}</p>
          </div>
          <div className="element-status">
            <span>{strengthLabel}</span>
            <span>
              {yinYangLabel}
              {dayElement}
            </span>
          </div>
          <p className="chart-summary">{chart.personality.summary}</p>
        </section>

        <section className="chart-distribution" aria-label="五行分布">
          <h2>五行分布</h2>
          {distributionOrder.map((item) => {
            const value = chart.five_elements[item.key]
            const percent = total > 0 ? Math.round((value / total) * 100) : 0
            const isActive = item.key === chart.day_element
            return (
              <div className={`bar-row${isActive ? ' active' : ''}`} key={item.key}>
                <span>{item.label}</span>
                <div className="bar">
                  <i style={{ width: `${percent}%` }} />
                </div>
                <b>{percent}%</b>
              </div>
            )
          })}
        </section>

        <section className="chart-pillars" aria-label="四柱命盘">
          <h2>四柱命盘</h2>
          <div className="pillar-grid">
            {(Object.keys(pillarLabels) as Array<keyof typeof pillarLabels>).map((key) => (
              <div className={`pillar${key === 'day' ? ' pillar--day' : ''}`} key={key}>
                <small>{pillarLabels[key]}</small>
                <strong>{chart.four_pillars[key]}</strong>
              </div>
            ))}
          </div>
        </section>

        <div className="chart-footer">
          <Link className="primary-button" to="/preferences">
            <span>寻找与我合拍的人</span>
            <span className="primary-button__arrow" aria-hidden="true">
              →
            </span>
          </Link>
          <Link className="text-link chart-report-link" to="/report/personal">
            查看完整五行报告 →
          </Link>
        </div>
      </main>
    </AppShell>
  )
}
