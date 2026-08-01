import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { ApiError, TOKEN_STORAGE_KEY } from '../../lib/api'
import { getPointsBalance, redeemPoints, type RedeemPackage } from './api'

type PackageMeta = {
  pkg: RedeemPackage
  title: string
  desc: string
  amount: string
}

const PACKAGES: PackageMeta[] = [
  { pkg: 'single', title: '单次兑换', desc: '兑换 1 次深度报告体验', amount: '+1' },
  { pkg: 'triple', title: '三连兑换', desc: '一次兑换 3 次，更划算', amount: '+3' },
]

export function PointsPage() {
  const [balance, setBalance] = useState<number | null>(null)
  const [completion, setCompletion] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<RedeemPackage | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) {
      setError('体验身份已失效，请重新开始')
      return
    }
    getPointsBalance()
      .then((result) => {
        setBalance(result.balance)
        if (typeof result.completion_percent === 'number') setCompletion(result.completion_percent)
      })
      .catch((caught) => setError(caught instanceof ApiError ? caught.message : '积分加载失败，请稍后重试'))
  }, [])

  async function handleRedeem(pkg: RedeemPackage) {
    if (!sessionStorage.getItem(TOKEN_STORAGE_KEY)) {
      setError('体验身份已失效，请重新开始')
      return
    }
    setBusy(pkg)
    setError('')
    setNotice('')
    try {
      const result = await redeemPoints(pkg)
      setBalance(result.balance)
      setNotice(`兑换成功，获得 ${result.redeemed} 次体验`)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '兑换失败，请稍后重试')
    } finally {
      setBusy(null)
    }
  }

  const completionValue = Math.min(Math.max(completion ?? 0, 0), 100)

  return (
    <AppShell>
      <main className="relation-report">
        <header className="report-topline">
          <Link className="icon-button" to="/report/personal" aria-label="返回报告">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </Link>
          <span className="section-kicker">POINTS · 积分与完成度</span>
          <span aria-hidden="true" style={{ width: '2.75rem' }} />
        </header>

        <div className="report-title">
          <h1>我的积分</h1>
          <p>用积分解锁更多深度体验</p>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <section className="report-hero">
          <small>当前积分余额</small>
          <strong>{balance ?? '—'}</strong>
        </section>

        {completion !== null && (
          <section className="report-section" aria-label="资料完成度">
            <span>PROFILE · 完成度</span>
            <h2>资料完成度 {completionValue}%</h2>
            <div className="chat-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completionValue} aria-label="资料完成度">
              <i style={{ width: `${completionValue}%` }} />
            </div>
          </section>
        )}

        {notice && (
          <section className="report-section unlocked" aria-label="兑换结果">
            <span>REDEEM · 兑换成功</span>
            <p className="report-section__lead">{notice}</p>
          </section>
        )}

        <div className="report-locked-title">
          <span className="section-kicker">REDEEM · 模拟兑换</span>
          <p>选择一个套餐进行兑换</p>
        </div>

        {PACKAGES.map((meta) => (
          <section className="report-section" key={meta.pkg} aria-label={meta.title}>
            <div className="redeem-row">
              <div>
                <h2>{meta.title}</h2>
                <p className="report-section__lead">{meta.desc}</p>
              </div>
              <span className="redeem-amount">{meta.amount}</span>
            </div>
            <button
              className="action"
              type="button"
              disabled={busy !== null}
              onClick={() => void handleRedeem(meta.pkg)}
            >
              {busy === meta.pkg ? '正在兑换…' : '立即兑换'}
            </button>
          </section>
        ))}

        <div className="report-footer">
          <Link className="action secondary" to="/report/personal">返回个人报告</Link>
        </div>
      </main>
    </AppShell>
  )
}
