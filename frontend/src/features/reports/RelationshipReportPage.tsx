import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { TOKEN_STORAGE_KEY } from '../../lib/api'
import { getRelationshipReport } from './api'

export function RelationshipReportPage() {
  const { matchId = '' } = useParams(); const [report, setReport] = useState<Record<string, unknown> | null>(null); const [error, setError] = useState('')
  useEffect(() => { if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) return; getRelationshipReport(matchId).then((r) => setReport(r.content)).catch(() => setError('报告生成失败，请稍后重试')) }, [matchId])
  const keywords = Array.isArray(report?.keywords) ? report.keywords as string[] : []
  return <AppShell><main className="report-page"><header><span className="section-kicker">SYNASTRY · 五行合盘</span><h1>关系报告</h1><p>基于双方命盘结构与相处偏好的共同洞察</p></header>
    {!report && !error && <div className="recommendation-state">正在生成关系洞察…</div>}{error && <p className="form-error">{error}</p>}{report && <>
      <section className="report-hero"><small>关系类型</small><strong>{String(report.relationship_type || '同频关系')}</strong><div className="keyword-row">{keywords.map((x) => <span key={x}>{x}</span>)}</div></section>
      <section className="report-section"><span>01 · 关系优势</span><h2>彼此推动，也彼此看见</h2><p>{String(report.summary || report.reason || '你们的五行能量存在自然流动，在保持真实表达时，更容易形成稳定而有成长感的连接。')}</p></section>
      <section className="report-section"><span>02 · 相处建议</span><h2>为差异留出呼吸空间</h2><p>不要急于把每一次不同理解为不合。先表达感受，再讨论答案，会让这段关系走得更稳。</p></section>
      <Link className="submit-button report-home" to="/discover">查看下一次缘分</Link></>}
  </main></AppShell>
}
