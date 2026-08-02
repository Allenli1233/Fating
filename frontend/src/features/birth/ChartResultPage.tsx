import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import type { ChartResult } from './types'

// 后端 master 分支的 PersonalityProfile 已带 relationship_energy / communication_tip，
// 但共享的 types.ts 仅声明 code/name/summary，这里就地扩展以只读方式取用（不改共享类型）。
type Personality = ChartResult['personality'] & {
  relationship_energy?: string
  communication_tip?: string
}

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

// 日主五行 → 命盘意象山水图。原型土用 earth-mountain；缺失的元素回退到十天干立绘（必然存在），
// 再兜底通用山图。全部为 public/assets 下的绝对路径。
const elementLandscape: Record<string, string> = {
  earth: '/assets/earth-mountain.png',
  fire: '/assets/fire-volcano.png',
  water: '/assets/water-flow.png',
}
const dayMasterSlug: Record<string, string> = {
  甲: 'jia-wood',
  乙: 'yi-wood',
  丙: 'bing-fire',
  丁: 'ding-fire',
  戊: 'wu-earth',
  己: 'ji-earth',
  庚: 'geng-metal',
  辛: 'xin-metal',
  壬: 'ren-water',
  癸: 'gui-water',
}

// 「适合的关系能量」两枚大字：沿用原型对土显示「木 火」的逻辑 = 克我(带来成长) + 生我(带来滋养)。
const controllingElement: Record<string, string> = {
  wood: '金',
  fire: '水',
  earth: '木',
  metal: '火',
  water: '土',
}
const generatingElement: Record<string, string> = {
  wood: '水',
  fire: '木',
  earth: '火',
  metal: '土',
  water: '金',
}

// 性格关键词按日主五行取（后端不返回关键词数组，与原型一致的静态视觉内容）。土保持与原型相同。
const elementTraits: Record<string, string[]> = {
  wood: ['进取', '有主见', '正直', '成长', '行动力'],
  fire: ['热情', '有感染力', '真诚', '勇敢', '外向'],
  earth: ['踏实', '可靠', '包容', '稳重', '有责任感'],
  metal: ['果断', '有原则', '敏锐', '坦诚', '重品质'],
  water: ['细腻', '善共情', '灵活', '有想象力', '适应力强'],
}

export function ChartResultPage() {
  const navigate = useNavigate()
  const stored = sessionStorage.getItem('fating:chart')
  const chart = stored ? (JSON.parse(stored) as ChartResult) : null

  if (!chart) {
    return (
      <AppShell>
        <section className="screen report-card">
          <div className="topline report-topline">
            <button className="icon-button" type="button" aria-label="返回" onClick={() => navigate('/onboarding/birth')}>
              <Icon name="back" />
            </button>
            <h2>你的五行人格卡</h2>
            <span />
          </div>
          <section className="personal-summary">
            <h2>还没有命盘结果</h2>
            <p>请先返回填写出生信息，生成你的五行人格卡。</p>
          </section>
          <div className="card-footer">
            <button className="action report-action" type="button" onClick={() => navigate('/onboarding/birth')}>
              <span>返回填写出生信息</span>
              <Icon name="arrow" />
            </button>
          </div>
        </section>
      </AppShell>
    )
  }

  const personality = chart.personality as Personality
  const dayElement = elementCn[chart.day_element] ?? ''
  const total = distributionOrder.reduce((sum, item) => sum + chart.five_elements[item.key], 0)
  const strengthLabel = chart.strength_type === 'weak' ? '身弱' : '身强'
  const yinYangLabel = chart.yin_yang === 'yin' ? '阴' : '阳'
  const heroImage =
    elementLandscape[chart.day_element] ??
    (dayMasterSlug[chart.day_master]
      ? `/assets/day-master-${dayMasterSlug[chart.day_master]}.png`
      : '/assets/earth-mountain.png')
  const energyGlyph = [controllingElement[chart.day_element], generatingElement[chart.day_element]]
    .filter(Boolean)
    .join(' ')
  const traits = elementTraits[chart.day_element] ?? []

  return (
    <AppShell>
      <section className="screen report-card scroll">
        <div className="topline report-topline">
          <button className="icon-button" type="button" aria-label="返回" onClick={() => navigate('/onboarding/birth')}>
            <Icon name="back" />
          </button>
          <h2>你的五行人格卡</h2>
          <button className="icon-button" type="button" aria-label="分享">
            <Icon name="share" />
          </button>
        </div>

        <section className="element-hero" aria-label={`${chart.day_master}${dayElement}，${personality.name}`}>
          <img className="element-landscape" src={heroImage} alt="" />
          <div className="element-hero-copy">
            <p>日主</p>
            <h1 aria-label={personality.name}>
              {chart.day_master}
              {dayElement}
            </h1>
            <strong>{personality.name}</strong>
          </div>
          <div className="element-status">
            <span>{strengthLabel}</span>
            <span>
              {yinYangLabel}
              {dayElement}
            </span>
          </div>
        </section>

        <section className="personal-summary" aria-labelledby="personalSummaryTitle">
          <h2 id="personalSummaryTitle">你的整体画像</h2>
          <p>{personality.summary}</p>
        </section>

        <section className="report-distribution">
          <h2>五行分布</h2>
          {distributionOrder.map((item, index) => {
            const value = chart.five_elements[item.key]
            const percent = total > 0 ? Math.round((value / total) * 100) : 0
            const isActive = item.key === chart.day_element
            return (
              <div
                className={`bar-row${isActive ? ' active' : ''}`}
                style={{ '--i': index } as CSSProperties}
                key={item.key}
              >
                <span>{item.label}</span>
                <div className="bar">
                  <i style={{ width: `${percent}%` }} />
                </div>
                <b>{percent}%</b>
              </div>
            )
          })}
        </section>

        <section className="trait-section">
          <h2>性格关键词</h2>
          <div className="traits">
            {traits.map((trait) => (
              <span key={trait}>{trait}</span>
            ))}
          </div>
        </section>

        <section className="energy-section">
          <h2>适合的关系能量</h2>
          <div>
            {energyGlyph && <strong>{energyGlyph}</strong>}
            <p>{personality.relationship_energy ?? '与你互补的能量，能激发成长与温暖。'}</p>
          </div>
        </section>

        {personality.communication_tip && (
          <section className="personal-summary">
            <h2>沟通提醒</h2>
            <p>{personality.communication_tip}</p>
          </section>
        )}

        <div className="card-footer">
          <button className="action report-action" type="button" onClick={() => navigate('/preferences')}>
            <span>寻找与我合拍的人</span>
            <Icon name="arrow" />
          </button>
        </div>
      </section>
    </AppShell>
  )
}
