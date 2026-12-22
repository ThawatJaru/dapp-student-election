import { useState } from 'react'
import { isAddress } from 'viem'
import { useReadContract, useReadContracts } from 'wagmi'
import { electionContract } from '../contract'
import { useElection, type Election } from '../hooks/useElection.ts'
import { useTx } from '../hooks/useTx.ts'
import { Card, PhaseBanner, TxStatus } from './ui.tsx'
import { Avatar } from './art'
import { eth, shortAddress } from '../hooks/format.ts'

export function AdminDashboard() {
  const e = useElection()
  if (!e.ready) {
    return <p className="alert info">{e.isError ? 'Could not read the contract. Check the address and network.' : 'Loading election…'}</p>
  }
  return (
    <div className="dashboard">
      <div className="page-head">
        <span className="eyebrow">Election office</span>
        <h1>Admin dashboard</h1>
        <p className="muted">Manage the student register, candidates and the vote.</p>
      </div>
      <PhaseBanner e={e} />
      <ElectionControls e={e} />
      <Students e={e} />
      <Candidates e={e} />
    </div>
  )
}

function ElectionControls({ e }: { e: Election }) {
  const tx = useTx()
  const busy = tx.pending !== null
  const send = (label: string, functionName: 'startVoting' | 'finalizeElection' | 'withdraw') =>
    tx.send(label, { ...electionContract, functionName })

  return (
    <Card title="Election controls">
      <div className="stats">
        <div><span className="muted">Candidates</span><strong>{e.candidates.length} / {e.maxCandidates}</strong></div>
        <div><span className="muted">Total votes</span><strong>{e.candidates.reduce((s, c) => s + c.voteCount, 0n).toString()}</strong></div>
        <div><span className="muted">Fees held</span><strong>{eth(e.balance)}</strong></div>
      </div>
      <div className="steps">
        <Step n={1} title="Start voting" hint="Closes candidate enrollment (even with fewer than 5 candidates) and opens a 15 minute voting window." done={e.votingStartTime !== 0}>
          <button
            disabled={busy || (e.phase !== 'applications-open' && e.phase !== 'applications-closed') || e.eligibleCount === 0}
            title={e.eligibleCount === 0 ? 'Needs at least one candidate who is not disqualified' : undefined}
            onClick={() => send('Start voting', 'startVoting')}
          >
            Start voting
          </button>
        </Step>
        <Step n={2} title="Finalize" hint="After voting ends. Ties go to you to resolve below." done={e.electionFinalized}>
          <button disabled={busy || e.phase !== 'voting-ended'} onClick={() => send('Finalize election', 'finalizeElection')}>
            Finalize election
          </button>
        </Step>
        <Step n={3} title="Withdraw fees" hint="Sends collected application fees to the admin wallet." done={false}>
          <button className="secondary" disabled={busy || e.balance === 0n} onClick={() => send('Withdraw fees', 'withdraw')}>
            Withdraw {eth(e.balance)}
          </button>
        </Step>
      </div>
      <TxStatus tx={tx} />
    </Card>
  )
}

function Step({ n, title, hint, done, children }: { n: number; title: string; hint: string; done: boolean; children: React.ReactNode }) {
  return (
    <div className={`step ${done ? 'done' : ''}`}>
      <span className="step-n">{done ? '✓' : n}</span>
      <div className="step-body">
        <strong>{title}</strong>
        <span className="muted small">{hint}</span>
      </div>
      {children}
    </div>
  )
}

function Students({ e }: { e: Election }) {
  const tx = useTx()
  const [newAddr, setNewAddr] = useState('')
  const [filter, setFilter] = useState('')
  const { data: students = [] } = useReadContract({
    ...electionContract,
    functionName: 'getAllStudents',
  })

  const fields = ['isStudent', 'isWhitelisted', 'isBlacklisted', 'eligibilityScore', 'hasVoted', 'hasApplied'] as const
  const { data: details } = useReadContracts({
    allowFailure: false,
    contracts: students.flatMap((s) => fields.map((functionName) => ({ ...electionContract, functionName, args: [s] as const }))),
    query: { enabled: students.length > 0 },
  })

  const rows = students.map((addr, i) => {
    const d = details?.slice(i * fields.length, (i + 1) * fields.length)
    return {
      addr,
      active: d?.[0] as boolean | undefined,
      whitelisted: d?.[1] as boolean | undefined,
      blacklisted: d?.[2] as boolean | undefined,
      score: d?.[3] as bigint | undefined,
      voted: d?.[4] as boolean | undefined,
      applied: d?.[5] as boolean | undefined,
    }
  }).filter((r) => r.addr.toLowerCase().includes(filter.trim().toLowerCase()))

  const validNew = isAddress(newAddr.trim())
  const busy = tx.pending !== null

  async function register() {
    if (await tx.send('Register student', { ...electionContract, functionName: 'registerStudent', args: [newAddr.trim() as `0x${string}`] })) {
      setNewAddr('')
    }
  }

  return (
    <Card title={`Students (${students.length})`}>
      <div className="row">
        <input placeholder="Student wallet address 0x…" value={newAddr} onChange={(ev) => setNewAddr(ev.target.value)} />
        <button disabled={!validNew || busy} onClick={register}>Register student</button>
      </div>
      {newAddr && !validNew && <p className="muted small">Not a valid address.</p>}
      <TxStatus tx={tx} />

      {students.length > 0 && (
        <>
          <input className="filter" placeholder="Filter by address" value={filter} onChange={(ev) => setFilter(ev.target.value)} />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Wallet</th>
                  <th>Active</th>
                  <th>Whitelisted</th>
                  <th>Blacklisted</th>
                  <th>Score (needs &gt; {e.eligibilityScore})</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <StudentRow key={r.addr} r={r} tx={tx} busy={busy} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  )
}

type Row = { addr: `0x${string}`; active?: boolean; whitelisted?: boolean; blacklisted?: boolean; score?: bigint; voted?: boolean; applied?: boolean }

function StudentRow({ r, tx, busy }: { r: Row; tx: ReturnType<typeof useTx>; busy: boolean }) {
  const [score, setScore] = useState('')
  const scoreNum = Number(score)
  const validScore = score !== '' && Number.isInteger(scoreNum) && scoreNum >= 0 && scoreNum <= 100
  const short = shortAddress(r.addr)

  return (
    <tr>
      <td className="mono" title={r.addr}>{short}</td>
      <td>
        <Toggle value={r.active} disabled={busy} onChange={(v) => tx.send(`${v ? 'Activate' : 'Deactivate'} ${short}`, { ...electionContract, functionName: 'setStudentStatus', args: [r.addr, v] })} />
      </td>
      <td>
        <Toggle value={r.whitelisted} disabled={busy || !r.active} onChange={(v) => tx.send(`${v ? 'Whitelist' : 'Un-whitelist'} ${short}`, { ...electionContract, functionName: 'setWhitelistStatus', args: [r.addr, v] })} />
      </td>
      <td>
        <Toggle danger title={r.applied ? 'Blacklisting a candidate disqualifies them from the election' : undefined} value={r.blacklisted} disabled={busy || !r.active} onChange={(v) => tx.send(`${v ? 'Blacklist' : 'Un-blacklist'} ${short}`, { ...electionContract, functionName: 'setBlacklist', args: [r.addr, v] })} />
      </td>
      <td>
        <div className="score">
          <span>{r.score?.toString() ?? '…'}</span>
          <input type="number" min={0} max={100} placeholder="new" value={score} onChange={(ev) => setScore(ev.target.value)} />
          <button
            className="secondary"
            disabled={busy || !validScore || !r.active}
            onClick={async () => {
              if (await tx.send(`Set score for ${short}`, { ...electionContract, functionName: 'setEligibilityScore', args: [r.addr, BigInt(scoreNum)] })) setScore('')
            }}
          >
            Save
          </button>
        </div>
      </td>
      <td className="small">
        {r.applied && <span className="badge candidate">Candidate</span>} {r.voted && <span className="badge">Voted</span>}
      </td>
    </tr>
  )
}

function Toggle({ value, onChange, disabled, danger, title }: { value?: boolean; onChange: (v: boolean) => void; disabled?: boolean; danger?: boolean; title?: string }) {
  if (value === undefined) return <span className="muted">…</span>
  return (
    <button
      className={`toggle ${value ? (danger ? 'on danger' : 'on') : ''}`}
      disabled={disabled}
      onClick={() => onChange(!value)}
      title={title ?? 'Click to change'}
    >
      {value ? 'Yes' : 'No'}
    </button>
  )
}

function Candidates({ e }: { e: Election }) {
  const tx = useTx()
  const total = e.candidates.reduce((s, c) => s + c.voteCount, 0n)
  return (
    <Card title={`Candidates (${e.candidates.length})`}>
      {e.phase === 'tie' && (
        <p className="alert info">There is a tie for first place. Pick the winner from the tied candidates below.</p>
      )}
      {e.candidates.some((c) => c.disqualified) && (
        <p className="muted small">Disqualified candidates can't receive votes or win. Remove them from the blacklist to reinstate them.</p>
      )}
      {e.candidates.length === 0 ? (
        <p className="muted">No one has applied yet. Eligible students apply from their own dashboard.</p>
      ) : (
        <ul className="candidates">
          {e.candidates.map((c) => {
            const pct = total > 0n ? Number((c.voteCount * 100n) / total) : 0
            const tied = e.phase === 'tie' && !c.disqualified && c.voteCount === e.maxVotes
            return (
              <li key={c.id.toString()} className={`${e.winner?.id === c.id ? 'winner' : ''} ${c.disqualified ? 'disqualified' : ''}`}>
                <div className="cand-head">
                  <Avatar name={c.name} id={c.id} />
                  <strong>#{c.id.toString()} {c.name}</strong>
                  {c.disqualified && <span className="badge danger">Disqualified</span>}
                  <span className="mono small" title={c.wallet}>{shortAddress(c.wallet)}</span>
                  <span className="votes">{c.voteCount.toString()} {c.voteCount === 1n ? 'vote' : 'votes'}</span>
                </div>
                <p className="manifesto">{c.manifesto}</p>
                <div className="bar"><span style={{ width: `${pct}%` }} /></div>
                {tied && (
                  <button disabled={tx.pending !== null} onClick={() => tx.send(`Select ${c.name} as winner`, { ...electionContract, functionName: 'selectWinner', args: [c.id] })}>
                    Select as winner
                  </button>
                )}
                {e.winner?.id === c.id && <span className="badge winner">Winner</span>}
              </li>
            )
          })}
        </ul>
      )}
      <TxStatus tx={tx} />
    </Card>
  )
}
