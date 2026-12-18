import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'

const variants = {
  primary: 'bg-accent text-white shadow-[0_8px_20px_rgb(29_78_216_/_0.28)] hover:bg-accent-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-paper',
  ghost: 'bg-transparent text-ink hover:bg-surface',
} as const

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
} as const

type Variant = keyof typeof variants
type Size = keyof typeof sizes

type CommonProps = {
  variant?: Variant
  size?: Size
  className?: string
  children: ReactNode
}

type NativeButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
    to?: undefined
  }

type LinkButtonProps = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'> & {
    to: string
  }

function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-md font-medium no-underline transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  )
}

function isLinkButton(props: NativeButtonProps | LinkButtonProps): props is LinkButtonProps {
  return typeof props.to === 'string'
}

export function Button(props: NativeButtonProps | LinkButtonProps) {
  const className = buttonClass(props.variant, props.size, props.className)

  if (isLinkButton(props)) {
    const { to, children, variant: _variant, size: _size, className: _className, ...rest } = props
    void _variant
    void _size
    void _className

    return (
      <Link to={to} className={className} {...rest}>
        {children}
      </Link>
    )
  }

  const {
    children,
    variant: _variant,
    size: _size,
    className: _className,
    to: _to,
    type = 'button',
    ...rest
  } = props
  void _variant
  void _size
  void _className
  void _to

  return (
    <button type={type} className={className} {...rest}>
      {children}
    </button>
  )
}
