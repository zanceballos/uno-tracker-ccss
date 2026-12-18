import { useState } from 'react'
import { TOURNAMENT_CONFIG } from '../config/tournament'
import { GitHubIcon } from './Icons'
import Modal from './Modal'

export default function Footer({ compactBottom = false }) {
  const [creditsOpen, setCreditsOpen] = useState(false)

  return (
    <footer
      className={`relative mx-auto mt-14 w-full max-w-5xl px-4 text-xs text-ink-muted ${
        compactBottom ? 'pb-10' : 'pb-24 md:pb-10'
      }`}
    >
      {/* Attribution & Partners Strip */}
      <div className="mb-3">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
          Built in collaboration with
        </p>
      </div>

      <div
        aria-label="Partners and attribution"
        className="grid grid-cols-2 items-center gap-x-6 gap-y-5 border-y border-white/15 py-5 sm:gap-x-8 md:flex md:items-center md:justify-between md:gap-8"
      >
        {TOURNAMENT_CONFIG.partners.map((p) => (
          <a
            key={p.id}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={p.label}
            className="group flex min-w-0 items-center gap-2.5 text-white opacity-70 transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100"
          >
            {p.logoSrc ? (
              <img
                src={p.logoSrc}
                alt={p.label}
                loading="lazy"
                className={`${p.logoClass ?? 'h-8'} w-auto max-w-full object-contain`}
              />
            ) : (
              <>
                {p.icon === 'github' && <GitHubIcon className="size-6 shrink-0" />}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-base font-extrabold tracking-[0.04em] text-white sm:text-lg">
                      {p.wordmark}
                    </span>
                    {p.badge && (
                      <span className="rounded border border-white/45 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-white">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <span
                    className={`mt-0.5 block truncate text-[11px] leading-snug text-white/75 ${
                      p.icon === 'github' ? 'font-mono' : 'font-medium'
                    }`}
                  >
                    {p.sub}
                  </span>
                </div>
              </>
            )}
          </a>
        ))}
      </div>

      {/* Bottom Utility Row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-ink-muted">
        <p>
          <span className="font-bold text-white">{TOURNAMENT_CONFIG.appName}</span>
          {' · '}
          {TOURNAMENT_CONFIG.organisation}
        </p>
        <button
          type="button"
          onClick={() => setCreditsOpen(true)}
          className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted underline-offset-4 hover:text-white hover:underline"
        >
          Project Credits &amp; Support
        </button>
      </div>

      {creditsOpen && (
        <Modal title="Project Credits" onClose={() => setCreditsOpen(false)}>
          <p className="text-sm text-ink-muted">{TOURNAMENT_CONFIG.credits.group}</p>
          <ul className="mt-4 divide-y divide-dashed divide-white/15 rounded-2xl border border-white/20 bg-uno-black px-3.5">
            {TOURNAMENT_CONFIG.credits.members.map((m) => (
              <li key={m.email} className="flex flex-wrap items-center justify-between gap-1 py-2.5 text-sm">
                <span className="font-bold text-white">{m.name}</span>
                <a href={`mailto:${m.email}`} className="font-mono text-xs text-ink-muted underline hover:text-white">
                  {m.email}
                </a>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </footer>
  )
}
