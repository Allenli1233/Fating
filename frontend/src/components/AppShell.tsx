import type { ReactNode } from 'react'

interface AppShellProps {
  children: ReactNode
  /**
   * Optional extra class merged onto `.app`. The prototype needs only `.app`
   * (the fixed-height, mobile-width positioning context for `.screen`), but the
   * prop is kept optional so existing callers keep type-checking.
   */
  className?: string
}

/**
 * AppShell — minimal fixed-width mobile container. It provides the `.app`
 * positioning context that each `<section className="screen ...">` renders into
 * (`.screen` is position:absolute inset:0; `.screen.scroll` scrolls internally).
 * The old glow/content wrapper and phone chrome are intentionally removed for web.
 */
export function AppShell({ children, className }: AppShellProps) {
  return <div className={className ? `app ${className}` : 'app'}>{children}</div>
}
