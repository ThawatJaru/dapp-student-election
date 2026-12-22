import type { ReactNode } from 'react'
import { PHASE_LABEL, formatCountdown, type Election } from '../hooks/useElection.ts'

export function Card({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function TxStatus({ tx }: { tx: { pending: string | null; error: string | null; success: string | null } }) {
  if (tx.pending) return <p className="alert info">{tx.pending}: confirm in your wallet, then wait for the block…</p>
  if (tx.error) return <p className="alert error">{tx.error}</p>
  if (tx.success) return <p className="alert ok">{tx.success}</p>
  return null
}

export function PhaseBanner({ e }: { e: Election }) {
  return (
    <div className={`phase phase-${e.phase}`}>
      <strong>{PHASE_LABEL[e.phase]}</strong>
      {e.phase === 'voting' && <span> · {formatCountdown(e.secondsLeft)} left</span>}
      {e.phase === 'applications-open' && (
        <span>
          {' '}· {e.candidates.length} / {e.maxCandidates} candidates
        </span>
      )}
      {e.phase === 'finalized' && e.winner && (
        <span> · Winner: {e.winner.name} ({e.winner.voteCount.toString()} votes)</span>
      )}
    </div>
  )
}

export function Check({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className={ok ? 'check ok' : 'check no'}>
      <span aria-hidden>{ok ? '✓' : '✗'}</span> {children}
    </li>
  )
}
