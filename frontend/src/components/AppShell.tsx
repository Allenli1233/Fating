import type { ReactNode } from 'react'

interface AppShellProps {
  children: ReactNode
  className?: string
}

export function AppShell({ children, className = '' }: AppShellProps) {
  return (
    <div className={`app-shell ${className}`}>
      <div className="app-shell__glow" aria-hidden="true" />
      <div className="app-shell__content">{children}</div>
    </div>
  )
}
