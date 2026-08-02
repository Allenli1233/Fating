import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import { relationshipModes, type RelationshipMode } from '../../features/shared/relationshipData'
import { getNextRecommendation, startConversation, type Recommendation } from './api'

// 五行方向关系的简短中文标注（连接线上显示，避免露出内部枚举值如 generate_me）
const RELATION_SHORT: Record<string, string> = {
  same: '同频',
  i_generate: '你滋养TA',
  generate_me: 'TA滋养你',
  i_control: '你推动TA',
  control_me: 'TA激发你',
}

// 把后端返回的方向关系映射到地基移植的 relationshipModes（丰富视觉内容的来源）。
// 顺序与 relationshipModes 对齐：生我/同我/我生/克我/我克。
const MODE_BY_RELATION: Record<string, number> = {
  generate_me: 0, // 生我 · 火生土
  same: 1, // 同我 · 双土同气
  i_generate: 2, // 我生 · 土生金
  control_me: 3, // 克我 · 木疏土
  i_control: 4, // 我克 · 土克水
}

function modeForRecommendation(recommendation: Recommendation): RelationshipMode {
  const index = MODE_BY_RELATION[recommendation.directional_relation]
  return relationshipModes[index ?? 1]
}

export function DiscoverPage() {
  const navigate = useNavigate()
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [topicIndex, setTopicIndex] = useState(0)
  const [promptOverride, setPromptOverride] = useState('')
  const initialLoadStarted = useRef(false)

  const loadRecommendation = useCallback(async () => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY)
    if (!token) {
      setError('体验身份已失效，请重新开始')
      setBusy(false)
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await getNextRecommendation()
      sessionStorage.setItem('fating:recommendation', JSON.stringify(result))
      setRecommendation(result)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '暂时无法获取推荐')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    if (initialLoadStarted.current) return
    initialLoadStarted.current = true
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY)
    if (!token) return
    getNextRecommendation()
      .then((result) => {
        sessionStorage.setItem('fating:recommendation', JSON.stringify(result))
        setRecommendation(result)
      })
      .catch((caught) => setError(caught instanceof ApiError ? caught.message : '暂时无法获取推荐'))
      .finally(() => setBusy(false))
  }, [])

  // 换一位推荐时，破冰话题回到后端的 icebreaker 起点。
  useEffect(() => {
    setTopicIndex(0)
    setPromptOverride('')
  }, [recommendation?.match_id])

  async function handleStartConversation() {
    if (!recommendation) return
    setBusy(true)
    setError('')
    try {
      const conversation = await startConversation(recommendation.match_id)
      sessionStorage.setItem('fating:conversation', JSON.stringify(conversation))
      navigate(`/conversations/${conversation.id}`)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '创建聊天失败，请重试')
      setBusy(false)
    }
  }

  const relation = recommendation ? modeForRecommendation(recommendation) : null
  // 默认展示后端 icebreaker；「换个话题」在 relationshipData 的 prompts 间循环；追问按钮直接覆盖。
  const sparkPrompt =
    recommendation && relation
      ? promptOverride ||
        (topicIndex === 0
          ? recommendation.icebreaker
          : relation.prompts[(topicIndex - 1) % relation.prompts.length])
      : ''

  return (
    <AppShell>
      <section className="screen recommendation-screen">
        <div className="topline">
          <button className="icon-button" type="button" aria-label="返回" onClick={() => navigate(-1)}>
            <Icon name="back" />
          </button>
          <h2>今日推荐</h2>
          <span className="rec-remaining">
            今日剩余 {recommendation?.remaining_daily_opportunities ?? '—'} 次
          </span>
        </div>

        {busy && !recommendation && <div className="screen-state">正在寻找与你同频的人…</div>}
        {error && !recommendation && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {recommendation && relation && (
          <>
            <div className="match-rings">
              <div className="person-ring me">
                <div>
                  <small>你</small>
                  <strong>{recommendation.viewer_day_master}</strong>
                </div>
              </div>
              <div className="ring-link">
                <svg className="link-plant" viewBox="0 0 48 48" aria-hidden="true">
                  <path d="M24 42V21" />
                  <path d="M24 30c-6.8-.6-11.2-5-12.6-11.8C18.2 18.8 22.6 23 24 30Z" />
                  <path d="M24 23c1-7.6 5.7-12.2 13.2-13.2C36.2 17.4 31.6 22 24 23Z" />
                </svg>
                <i className="link-line" />
                <em>{RELATION_SHORT[recommendation.directional_relation] ?? recommendation.relationship_type}</em>
              </div>
              <div className="person-ring">
                <div>
                  <small>对方</small>
                  <strong>{recommendation.candidate_day_master}</strong>
                </div>
              </div>
            </div>

            <div className="match-copy">
              <h2>
                {recommendation.viewer_day_master} × {recommendation.candidate_day_master}
              </h2>
              <p>{recommendation.reason}</p>
              <div className="keywords">
                {recommendation.keywords.map((keyword) => (
                  <span className="pill" key={keyword}>
                    {keyword}
                  </span>
                ))}
              </div>

              <section className="match-score" aria-label="匹配结论">
                <div className="score-head">
                  <span>匹配结论</span>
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

              <div className="match-reasons" aria-label="合拍原因">
                {relation.reasons.map((reason, index) => (
                  <div key={reason}>
                    <span>{index === 0 ? '你带来' : '对方带来'}</span>
                    <strong>{reason}</strong>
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

            <section className="match-insights" aria-labelledby="insightTitle">
              <div className="insight-head">
                <h3 id="insightTitle">关系速览</h3>
                <span>{relation.elements}</span>
              </div>
              <dl className="insight-grid">
                <div>
                  <dt>五行互动</dt>
                  <dd>{relation.flow}</dd>
                </div>
                <div>
                  <dt>相处节奏</dt>
                  <dd>{relation.pace}</dd>
                </div>
                <div>
                  <dt>沟通提醒</dt>
                  <dd>{relation.reminder}</dd>
                </div>
              </dl>
              <div className="insight-advice">
                <span>相处建议</span>
                <p>{relation.advice}</p>
              </div>
            </section>

            <section className="conversation-spark" aria-labelledby="sparkTitle">
              <div className="conversation-head">
                <div>
                  <span id="sparkTitle">今日破冰</span>
                  <em>{relation.promptCategory}</em>
                </div>
                <button
                  className="topic-refresh"
                  type="button"
                  aria-label="换一个破冰话题"
                  onClick={() => {
                    setPromptOverride('')
                    setTopicIndex((index) => index + 1)
                  }}
                >
                  换个话题
                </button>
              </div>
              <p>{sparkPrompt}</p>
              <small className="prompt-hint">接话提示：{relation.promptHint}</small>
              <div className="prompt-followups" aria-label="可继续追问的话题">
                {relation.followups.map((followup) => (
                  <button key={followup} type="button" onClick={() => setPromptOverride(followup)}>
                    {followup}
                  </button>
                ))}
              </div>
            </section>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="match-actions">
              <button
                className="action secondary"
                type="button"
                aria-label="换一个推荐"
                disabled={busy}
                onClick={() => void loadRecommendation()}
              >
                换一个
              </button>
              <button className="action" type="button" disabled={busy} onClick={() => void handleStartConversation()}>
                {busy ? '正在连接…' : '开始聊天'}
              </button>
            </div>
          </>
        )}
      </section>
    </AppShell>
  )
}
