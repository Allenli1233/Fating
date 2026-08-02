import { Link } from 'react-router-dom'

import { AppShell } from '../../components/AppShell'
import { Icon } from '../../components/Icon'

/**
 * LandingPage — faithful React port of the prototype cover screen
 * (app.js screens[0], `<section class="screen cover">`).
 *
 * Pure static screen: no API, no sessionStorage. The cover background image is
 * supplied by the `.cover` CSS rule in styles/index.css, so nothing is set here.
 * "开始探索" navigates to the birth-profile onboarding.
 */
export function LandingPage() {
  return (
    <AppShell>
      <section className="screen cover">
        <div className="brand">
          Fating<sup>+</sup>
        </div>
        <div className="cover-copy">
          <h1 aria-label="FIND YOUR FATE">
            FIND
            <br />
            YOUR
            <br />
            <span>FATE</span>
          </h1>
          <p>
            用五行遇见合拍的你
            <br />
            探索属于你们的缘分
          </p>
        </div>
        <Link className="action cover-action" to="/onboarding/birth">
          <span>开始探索</span>
          <Icon name="arrow" className="action-icon" />
        </Link>
      </section>
    </AppShell>
  )
}
