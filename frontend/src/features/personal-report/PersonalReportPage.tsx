import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import {
  getFreePersonalReport,
  getPaidReport,
  unlockReport,
  type PaidReportType,
  type ReportPayload,
} from './api'

type PaidMeta = {
  type: PaidReportType
  kicker: string
  title: string
  blurb: string
  preview: string
  priceCents: number
}

const PAID_REPORTS: PaidMeta[] = [
  {
    type: 'career_report',
    kicker: 'CAREER · 事业',
    title: '事业方向深度分析',
    blurb: '从命盘结构解读你的职业选择、协作方式与发力节奏。',
    preview: '你更适合目标清晰、同时保留自主发挥空间的工作方式，先建立可衡量的小目标会更有推进感……',
    priceCents: 1990,
  },
  {
    type: 'wealth_report',
    kicker: 'WEALTH · 财运',
    title: '财务习惯深度分析',
    blurb: '看你的资金决策倾向、风险偏好与理财节奏。',
    preview: '你可能更适合稳定规划与弹性空间并存的资金管理方式，先建立安全缓冲会让你更从容……',
    priceCents: 1990,
  },
  {
    type: 'marriage_report',
    kicker: 'MARRIAGE · 婚姻',
    title: '亲密关系深度分析',
    blurb: '你在亲密关系里的期待、边界与相处节奏。',
    preview: '你重视关系的确定感，也需要双方保留调整和表达的空间，及时确认彼此期待会更稳……',
    priceCents: 2990,
  },
]

function formatPrice(cents: number) {
  return `¥${(cents / 100).toFixed(2)}`
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function ReportBody({ content }: { content: Record<string, unknown> }) {
  const summary = typeof content.summary === 'string' ? content.summary : ''
  const strengths = asStringList(content.strengths)
  const suggestions = asStringList(content.suggestions)
  const communicationTip = typeof content.communication_tip === 'string' ? content.communication_tip : ''
  const disclaimer = typeof content.disclaimer === 'string' ? content.disclaimer : ''

  return (
    <>
      {summary && <p className="report-section__lead">{summary}</p>}
      {strengths.length > 0 && (
        <div className="report-tags">
          {strengths.map((item) => (
            <span className="pill accent" key={item}>{item}</span>
          ))}
        </div>
      )}
      {suggestions.length > 0 && (
        <ul className="report-list">
          {suggestions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {communicationTip && (
        <p className="report-tip"><b>沟通建议 · </b>{communicationTip}</p>
      )}
      {disclaimer && <p className="report-disclaimer">{disclaimer}</p>}
    </>
  )
}

function LockedReportCard({ meta }: { meta: PaidMeta }) {
  const [content, setContent] = useState<Record<string, unknown> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // 挂载时探测是否已解锁：402 视为未解锁（保持锁定态，不报错）。
  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return
    let active = true
    getPaidReport(meta.type)
      .then((report) => { if (active) setContent(report.content) })
      .catch(() => { /* 未解锁或暂不可用，保持锁定预览态 */ })
    return () => { active = false }
  }, [meta.type])

  async function handleUnlock() {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) {
      setError('体验身份已失效，请重新开始')
      return
    }
    setBusy(true)
    setError('')
    try {
      await unlockReport(meta.type, meta.priceCents)
      const report = await getPaidReport(meta.type)
      setContent(report.content)
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : '解锁失败，请稍后重试'
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  if (content) {
    return (
      <section className="report-section unlocked" aria-label={meta.title}>
        <span>{meta.kicker}</span>
        <h2>{meta.title}</h2>
        <ReportBody content={content} />
      </section>
    )
  }

  return (
    <section className="report-section locked" aria-label={`${meta.title}（未解锁）`}>
      <span>{meta.kicker}</span>
      <h2>{meta.title}</h2>
      <p className="report-section__lead">{meta.blurb}</p>
      <div className="locked-preview">
        <p>{meta.preview}</p>
        <div className="locked-preview__veil" aria-hidden="true" />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="action" type="button" disabled={busy} onClick={() => void handleUnlock()}>
        {busy ? '正在解锁…' : `模拟支付 ${formatPrice(meta.priceCents)} 解锁`}
      </button>
    </section>
  )
}

export function PersonalReportPage() {
  const [free, setFree] = useState<ReportPayload | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) {
      setError('体验身份已失效，请重新开始')
      return
    }
    getFreePersonalReport()
      .then(setFree)
      .catch((caught) => setError(caught instanceof ApiError ? caught.message : '报告加载失败，请稍后重试'))
  }, [])

  const personalityName =
    free && typeof free.content.personality_name === 'string' ? free.content.personality_name : '五行人格'

  return (
    <AppShell>
      <main className="relation-report">
        <header className="report-topline">
          <Link className="icon-button" to="/onboarding/result" aria-label="返回命盘">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <span className="section-kicker">PERSONAL · 个人五行报告</span>
          <Link className="icon-button" to="/points" aria-label="我的积分">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v10M8.5 10.5h5a1.5 1.5 0 0 1 0 3h-5" /></svg>
          </Link>
        </header>

        <div className="report-title">
          <h1>我的五行报告</h1>
          <p>基于你的命盘结构生成的个人洞察</p>
        </div>

        {!free && !error && <div className="screen-state">正在生成你的五行报告…</div>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {free && (
          <>
            <section className="report-hero">
              <small>五行人格</small>
              <strong>{personalityName}</strong>
            </section>

            <section className="report-section" aria-label="免费个人报告">
              <span>FREE · 免费解读</span>
              <h2>你的五行底色</h2>
              <ReportBody content={free.content} />
            </section>

            <div className="report-locked-title">
              <span className="section-kicker">DEEP DIVE · 深度报告</span>
              <p>解锁更贴近你生活场景的深度分析</p>
            </div>

            {PAID_REPORTS.map((meta) => (
              <LockedReportCard key={meta.type} meta={meta} />
            ))}

            <div className="report-footer">
              <Link className="action secondary" to="/points">查看积分与完成度</Link>
            </div>
          </>
        )}
      </main>
    </AppShell>
  )
}
