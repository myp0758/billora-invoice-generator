import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'

type NavigationLinkProps = {
  to: string
  children: ReactNode
  onClick?: () => void
  className?: string
  current?: boolean
}

export function NavigationLink({ to, children, onClick, className, current = false }: NavigationLinkProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'rounded-sm text-sm font-medium text-ink-muted no-underline transition-colors duration-150 hover:text-ink',
        current && 'text-accent!',
        className,
      )}
    >
      {children}
    </Link>
  )
}
