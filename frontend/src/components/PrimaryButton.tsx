import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface PrimaryButtonProps {
  children: ReactNode
  to: string
}

export function PrimaryButton({ children, to }: PrimaryButtonProps) {
  return (
    <Link className="primary-button" to={to}>
      <span>{children}</span>
      <span className="primary-button__arrow" aria-hidden="true">
        →
      </span>
    </Link>
  )
}
