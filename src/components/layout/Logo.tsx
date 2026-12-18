import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-sm no-underline">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
        <rect width="32" height="32" rx="8" className="fill-accent" />
        <path d="M9 8.5h9.1L22.5 13V24H9V8.5Z" fill="none" stroke="#fffcf8" strokeWidth="1.4" />
        <path d="M17.8 8.5V13H22.5" fill="none" stroke="#fffcf8" strokeWidth="1.4" />
        <path d="M12 16.5h7M12 20h7" stroke="#fffcf8" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <span className="text-xl font-semibold tracking-[-0.04em] text-ink">Billora</span>
    </Link>
  )
}
