import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { TOKEN_STORAGE_KEY } from '../../lib/api'
import { getRelationshipReport } from './api'

export function RelationshipReportPage() {
  const { matchId = '' } = useParams()
  const [report, setReport] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')
  const recommendation = JSON.parse(sessionStorage.getItem('fating:recommendation') || '{}')

  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return
    getRelationshipReport(matchId)
      .then((r) => setReport(r.content))
      .catch(() => setError('报告生成失败，请稍后重试'))
  }, [matchId])

  const keywords = Array.isArray(report?.keywords) ? (report.keywords as string[]) : []
  const relationshipType = String(report?.relationship_type || recommendation.relationship_type || '同频关系')
  const pair = recommendation.viewer_day_master && recommendation.candidate_day_master
    ? `${recommendation.viewer_day_master} × ${recommendation.candidate_day_master}`
    : ''
  const summary = String(
    report?.summary || report?.reason ||
    '你们的五行能量存在自然流动，在保持真实表达时，更容易形成稳定而有成长感的连接。',
  )

  return (
    <AppShell>
      <main className="relation-report">
        <header className="report-topline">
          <Link className="icon-button" to={`/matches/${matchId}/reveal`} aria-label="返回">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <span className="section-kicker">SYNASTRY · 五行合盘</span>
          <span aria-hidden="true" style={{ width: '2.75rem' }} />
        </header>

        <div className="report-title">
          <h1>关系报告</h1>
          {pair && <div className="report-pair">{pair}</div>}
          <p>基于双方命盘结构与相处偏好的共同洞察</p>
        </div>

        {!report && !error && <div className="screen-state">正在生成关系洞察…</div>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {report && (
          <>
            <section className="report-hero">
              <small>关系类型</small>
              <strong>{relationshipType}</strong>
              {keywords.length > 0 && (
                <div className="keywords">
                  {keywords.map((item) => <span className="pill accent" key={item}>{item}</span>)}
                </div>
              )}
            </section>

            <section className="report-section">
              <span>01 · 关系优势</span>
              <h2>彼此推动，也彼此看见</h2>
              <p>{summary}</p>
            </section>

            <section className="report-section">
              <span>02 · 相处建议</span>
              <h2>为差异留出呼吸空间</h2>
              <p>不要急于把每一次不同理解为不合。先表达感受，再讨论答案，会让这段关系走得更稳。</p>
            </section>

            <div className="report-footer">
              <Link className="action report-home" to="/discover">查看下一次缘分</Link>
            </div>
          </>
        )}
      </main>
    </AppShell>
  )
}
