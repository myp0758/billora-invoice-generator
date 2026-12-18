import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

type CardProps = {
  children: ReactNode
  className?: string
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn('rounded-lg border border-line bg-surface shadow-soft', className)}>{children}</div>
  )
}
