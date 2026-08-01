import { AppShell } from '../../components/AppShell'
import { PrimaryButton } from '../../components/PrimaryButton'

const elements = ['木', '火', '土', '金', '水']

export function LandingPage() {
  return (
    <AppShell className="landing-shell">
      <main className="landing-page">
        <header className="landing-header">
          <span className="wordmark">fating°</span>
          <span className="edition">五行有缘</span>
        </header>

        <section className="landing-hero">
          <p className="landing-kicker">基于五行关系的匿名相遇</p>
          <h1 className="landing-title" aria-label="FIND YOUR FATE">
            <span>FIND</span>
            <span>YOUR</span>
            <span className="landing-title__accent">FATE</span>
          </h1>
          <p className="landing-copy">
            先读懂自己的能量，
            <br />
            再遇见真正合拍的人。
          </p>
        </section>

        <div className="element-orbit" aria-hidden="true">
          <div className="element-orbit__core">缘</div>
          {elements.map((element, index) => (
            <span key={element} className={`element element--${index + 1}`}>
              {element}
            </span>
          ))}
        </div>

        <footer className="landing-footer">
          <PrimaryButton to="/onboarding/birth">开始探索</PrimaryButton>
          <p>出生信息仅用于命盘计算，不会展示给其他用户</p>
        </footer>
      </main>
    </AppShell>
  )
}
