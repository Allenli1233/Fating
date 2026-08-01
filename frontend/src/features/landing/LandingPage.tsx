import type { CSSProperties } from 'react'

import { AppShell } from '../../components/AppShell'
import { PrimaryButton } from '../../components/PrimaryButton'
import handsBackground from '../../assets/home-background-hands.png'

export function LandingPage() {
  return (
    <AppShell className="landing-shell">
      <main
        className="landing-page"
        style={{ '--hands-bg': `url(${handsBackground})` } as CSSProperties}
      >
        <div className="landing-backdrop" aria-hidden="true" />

        <header className="landing-header">
          <span className="wordmark">
            fating<sup>+</sup>
          </span>
        </header>

        <section className="landing-hero">
          <h1 className="landing-title" aria-label="FIND YOUR FATE">
            <span>FIND</span>
            <span>YOUR</span>
            <span className="landing-title__accent">
              FATE
              <svg className="landing-orbit" viewBox="0 0 240 120" aria-hidden="true">
                <ellipse cx="120" cy="60" rx="112" ry="42" transform="rotate(-14 120 60)" />
              </svg>
            </span>
          </h1>
          <p className="landing-copy">
            用五行遇见合拍的你
            <br />
            探索属于你们的缘分
          </p>
        </section>

        <footer className="landing-footer">
          <PrimaryButton to="/onboarding/birth">开始探索</PrimaryButton>
        </footer>
      </main>
    </AppShell>
  )
}
