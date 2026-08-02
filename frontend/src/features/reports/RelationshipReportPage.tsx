import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { TOKEN_STORAGE_KEY } from '../../lib/api'
import {
  relationshipModes,
  selfElement,
  type RelationshipMode,
} from '../../features/shared/relationshipData'
import { getRelationshipReport } from './api'

// 方向关系 → relationshipModes 下标（与 DiscoverPage 保持一致）。
const MODE_BY_RELATION: Record<string, number> = {
  generate_me: 0,
  same: 1,
  i_generate: 2,
  control_me: 3,
  i_control: 4,
}

const DIMENSION_NAMES = ['吸引力', '支持力', '稳定性', '成长性', '默契性']

function radarPoint(index: number, radius: number): string {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5
  return `${(radius * Math.cos(angle)).toFixed(1)},${(radius * Math.sin(angle)).toFixed(1)}`
}

const AXIS_ANCHORS: Array<[number, number, 'middle' | 'end' | 'start']> = [
  [120, 12, 'middle'],
  [238, 73, 'end'],
  [224, 174, 'end'],
  [16, 174, 'start'],
  [2, 73, 'start'],
]

export function RelationshipReportPage() {
  const navigate = useNavigate()
  const { matchId = '' } = useParams()
  const [reportContent, setReportContent] = useState<Record<string, unknown> | null>(null)
  const [tab, setTab] = useState(0)

  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}') as {
    viewer_day_master?: string
    candidate_day_master?: string
    directional_relation?: string
  }

  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY) || !matchId) return
    // 真实关系报告用于丰富关键词/类型；未双方同意时会失败，此处静默降级到本地数据。
    getRelationshipReport(matchId)
      .then((r) => setReportContent(r.content))
      .catch(() => undefined)
  }, [matchId])

  const relation: RelationshipMode =
    relationshipModes[MODE_BY_RELATION[recommendation.directional_relation ?? ''] ?? 1]
  const viewer = recommendation.viewer_day_master || `戊${selfElement}`
  const candidate = recommendation.candidate_day_master || relation.candidates[0]
  const keywords = Array.isArray(reportContent?.keywords)
    ? (reportContent!.keywords as string[])
    : relation.keywords
  const relationType = String(reportContent?.relationship_type || relation.relation)

  const dataPoints = relation.dimensions
    .map(([score], index) => radarPoint(index, (score / 100) * 70))
    .join(' ')

  const guideRows: Array<[string, string, string]> = [
    ['✓', '相处建议', relation.advice],
    ['✦', '沟通提醒', `相处中记得${relation.reminder}，小情绪不要攒到最后。`],
    ['□', '破冰话题', relation.prompts[1]],
  ]

  return (
    <AppShell>
      <section className="screen scroll relation-report">
        <div className="topline">
          <button className="icon-button" type="button" aria-label="返回" onClick={() => navigate(-1)}>
            <Icon name="back" />
          </button>
          <span />
          <button className="icon-button" type="button" aria-label="分享">
            <Icon name="share" />
          </button>
        </div>

        <div className="report-title">
          <h1>我们的关系报告</h1>
          <h1 style={{ marginTop: 13 }}>
            {viewer} × {candidate}
          </h1>
          <p>
            {relationType} · {keywords[0]} · {keywords[2]}
          </p>
        </div>

        <div className="tabs">
          <button className={tab === 0 ? 'active' : ''} type="button" onClick={() => setTab(0)}>
            关系概览
          </button>
          <button className={tab === 1 ? 'active' : ''} type="button" onClick={() => setTab(1)}>
            详细分析
          </button>
        </div>

        {tab === 0 ? (
          <>
            <svg className="radar" viewBox="0 0 240 190" aria-label="关系五维雷达图">
              <g transform="translate(120 90)">
                {[1, 0.75, 0.5, 0.25].map((s) => (
                  <polygon
                    key={s}
                    points={`0,${-70 * s} ${66 * s},${-22 * s} ${41 * s},${57 * s} ${-41 * s},${57 * s} ${-66 * s},${-22 * s}`}
                  />
                ))}
                <path
                  d="M0-70V70M-66-22 66 22M-41 57 41-57M41 57-41-57M66-22-66 22"
                  stroke="rgba(255,255,255,.13)"
                />
                <polygon className="data" points={dataPoints} />
              </g>
              <g fill="#8c9495" fontSize="10">
                {relation.dimensions.map(([score], index) => (
                  <text
                    key={DIMENSION_NAMES[index]}
                    x={AXIS_ANCHORS[index][0]}
                    y={AXIS_ANCHORS[index][1]}
                    textAnchor={AXIS_ANCHORS[index][2]}
                  >
                    {DIMENSION_NAMES[index]} <tspan>{score}</tspan>
                  </text>
                ))}
              </g>
            </svg>

            <section className="match-score" aria-label="综合契合度">
              <div className="score-head">
                <span>综合契合度</span>
                <strong>
                  <em>{relation.score}%</em>
                  {relation.scoreLabel}
                </strong>
              </div>
              <div className="score-track" role="img" aria-label={`契合指数 ${relation.score}%`}>
                <i style={{ width: `${relation.score}%` }} />
              </div>
              <p>{relation.scoreSummary}</p>
            </section>

            <div className="report-section">
              <h3>关系关键词</h3>
              <div className="keywords">
                {keywords.map((keyword) => (
                  <span className="pill" key={keyword}>
                    {keyword}
                  </span>
                ))}
              </div>
            </div>

            <div className="report-section">
              <h3>五行互动</h3>
              <p className="flow-note">{relation.explanation}</p>
              <dl className="insight-grid">
                <div>
                  <dt>关系类型</dt>
                  <dd>{relation.relation}</dd>
                </div>
                <div>
                  <dt>能量流向</dt>
                  <dd>{relation.flow}</dd>
                </div>
                <div>
                  <dt>相处节奏</dt>
                  <dd>{relation.pace}</dd>
                </div>
              </dl>
            </div>
          </>
        ) : (
          <>
            <div className="dim-list">
              {relation.dimensions.map(([score, note], index) => (
                <div className="dim-row" style={{ ['--i' as string]: index }} key={DIMENSION_NAMES[index]}>
                  <div className="dim-head">
                    <strong>{DIMENSION_NAMES[index]}</strong>
                    <b>{score}%</b>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${score}%` }} />
                  </div>
                  <p>{note}</p>
                </div>
              ))}
            </div>
            <div className="report-section">
              <h3>相处指南</h3>
              <div className="fusion-list">
                {guideRows.map(([symbol, title, description]) => (
                  <div className="fusion-row" key={title}>
                    <b>{symbol}</b>
                    <div>
                      <strong>{title}</strong>
                      <span>{description}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="match-scenes">
                <span>适合一起</span>
                <div>
                  {relation.scenes.map((scene) => (
                    <b key={scene}>{scene}</b>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="card-footer">
          <button className="action" type="button" onClick={() => navigate('/discover')}>
            查看下一次缘分
          </button>
        </div>
      </section>
    </AppShell>
  )
}
