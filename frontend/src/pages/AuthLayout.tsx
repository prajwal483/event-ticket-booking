import type { ReactNode } from 'react'
import { Brand } from '../components/Brand'

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="auth-page">
      <aside className="auth-art" aria-label="About Ticketly">
        <Brand />
        <div>
          <p className="eyebrow text-muted">LESS SCROLLING. MORE LIVING.</p>
          <p className="auth-headline">
            BE THERE.
            <br />
            <span>
              FEEL
              <br />
              EVERYTHING.
            </span>
          </p>
          <p className="auth-art-copy">
            The room before the first note. The crowd before the final whistle.
            Find your reason to go out.
          </p>
        </div>
        <p className="eyebrow auth-bottom">MUSIC / IDEAS / SPORT / CULTURE</p>
      </aside>
      <section className="auth-form-side">
        <div className="auth-form">
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          <p className="eyebrow text-brand-500">YOUR NEXT GOOD PLAN</p>
          <h1>{title}</h1>
          <p className="auth-form-subtitle">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  )
}
