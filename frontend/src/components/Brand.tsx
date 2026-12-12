export function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`brand ${className}`}>
      <svg viewBox="0 0 28 28" aria-hidden="true" className="brand-mark">
        <path
          d="M12 1h4v8l6-6 3 3-6 6h8v4h-8l6 6-3 3-6-6v8h-4v-8l-6 6-3-3 6-6H1v-4h8L3 6l3-3 6 6Z"
          fill="currentColor"
        />
      </svg>
      <span>
        ticketly<span className="brand-dot">.</span>
      </span>
    </span>
  )
}
