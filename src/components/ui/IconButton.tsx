import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '@/utils/cn'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  ref?: Ref<HTMLButtonElement>
}

export function IconButton({ label, className, type = 'button', children, ref, ...props }: IconButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-md text-ink transition-colors duration-150 hover:bg-surface',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
