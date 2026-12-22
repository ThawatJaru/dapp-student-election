import { useState } from 'react'
import { useReadContracts } from 'wagmi'
import { electionContract } from '../contract'
import { useElection, type Election } from '../hooks/useElection.ts'
import { useTx } from '../hooks/useTx.ts'
import { Card, Check, PhaseBanner, TxStatus } from './ui.tsx'
import { Avatar } from './art'
import { eth, shortAddress } from '../hooks/format.ts'

type Me = {
  whitelisted: boolean
  blacklisted: boolean
  score: number
  voted: boolean
  applied: boolean
}

export function StudentDashboard({ address }: { address: `0x${string}` }) {
  const e = useElection()
  const fields = ['isWhitelisted', 'isBlacklisted', 'eligibilityScore', 'hasVoted', 'hasApplied'] as const
  const { data } = useReadContracts({
    allowFailure: false,
    contracts: fields.map((functionName) => ({ ...electionContract, functionName, args: [address] as const })),
    query: { refetchInterval: 10_000 },
  })

  if (!e.ready || !data) {
    return <p className="alert info">{e.isError ? 'Could not read the contract. Check the address and network.' : 'Loading election…'}</p>
  }

  const me: Me = {
    whitelisted: data[0] as boolean,
    blacklisted: data[1] as boolean,
    score: Number(data[2] as bigint),
    voted: data[3] as boolean,
    applied: data[4] as boolean,
  }
  const myCandidate = e.candidates.find((c) => c.wallet.toLowerCase() === address.toLowerCase())

  return (
    <div className="dashboard">
      <div className="page-head">
        <span className="eyebrow">Student Council Election</span>
        <h1>Welcome, student</h1>
        <p className="muted">Check your status, run for a seat, and cast your vote.</p>
      </div>
      <PhaseBanner e={e} />
      {myCandidate && <CandidatePanel e={e} id={myCandidate.id} />}
      <div className={me.applied ? '' : 'grid-2'}>
        <MyStatus e={e} me={me} />
        {!me.applied && <Apply e={e} me={me} />}
      </div>
      <Ballot e={e} me={me} />
    </div>
  )
}

function MyStatus({ e, me }: { e: Election; me: Me }) {
  return (
    <Card title="My status">
      <ul className="checks">
        <Check ok>Registered student</Check>
        <Check ok={!me.blacklisted}>{me.blacklisted ? 'Blacklisted' : 'Not blacklisted'}</Check>
        <Check ok={me.whitelisted}>{me.whitelisted ? 'Whitelisted to run as candidate' : 'Not whitelisted to run as candidate'}</Check>
        <Check ok={me.score > e.eligibilityScore}>Eligibility score: {me.score} (needs more than {e.eligibilityScore})</Check>
        <Check ok={me.voted}>{me.voted ? 'You have voted' : 'You have not voted yet'}</Check>
      </ul>
    </Card>
  )
}

function Apply({ e, me }: { e: Election; me: Me }) {
  const tx = useTx()
  const [name, setName] = useState('')
  const [manifesto, setManifesto] = useState('')

  const reasons: string[] = []
  if (e.phase !== 'applications-open') reasons.push('Applications are closed.')
  if (me.blacklisted) reasons.push('You are blacklisted.')
  if (!me.whitelisted) reasons.push('The admin has not whitelisted you.')
  if (me.score <= e.eligibilityScore) reasons.push(`Your eligibility score must be more than ${e.eligibilityScore}.`)
  const eligible = reasons.length === 0

  return (
    <Card title="Run for election">
      {!eligible ? (
        <>
          <p className="muted">You can't apply as a candidate right now:</p>
          <ul className="plain">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </>
      ) : (
        <form
          className="form"
          onSubmit={(ev) => {
            ev.preventDefault()
            tx.send('Apply as candidate', {
              ...electionContract,
              functionName: 'applyAsCandidate',
              args: [name.trim(), manifesto.trim()],
              value: e.applicationFee,
            })
          }}
        >
          <p className="muted small">
            You are eligible. Applying costs {eth(e.applicationFee)} and can't be undone.
            {' '}{e.maxCandidates - e.candidates.length} of {e.maxCandidates} places left.
          </p>
          <label>
            Name shown on the ballot
            <input value={name} onChange={(ev) => setName(ev.target.value)} maxLength={60} required />
          </label>
          <label>
            Manifesto
            <textarea value={manifesto} onChange={(ev) => setManifesto(ev.target.value)} rows={4} maxLength={500} required />
          </label>
          <button type="submit" disabled={tx.pending !== null || !name.trim() || !manifesto.trim()}>
            Apply and pay {eth(e.applicationFee)}
          </button>
        </form>
      )}
      <TxStatus tx={tx} />
    </Card>
  )
}

function CandidatePanel({ e, id }: { e: Election; id: bigint }) {
  const c = e.candidates.find((x) => x.id === id)!
  const ranked = e.candidates.filter((x) => !x.disqualified).sort((a, b) => (b.voteCount > a.voteCount ? 1 : b.voteCount < a.voteCount ? -1 : 0))
  const rank = ranked.findIndex((x) => x.id === id) + 1
  const total = e.candidates.reduce((s, x) => s + x.voteCount, 0n)

  let status = 'Waiting for voting to start'
  if (e.phase === 'voting') status = 'Voting is open'
  if (e.phase === 'voting-ended') status = 'Voting ended, waiting to be finalized'
  if (e.phase === 'tie') status = !c.disqualified && c.voteCount === e.maxVotes ? 'You are tied for first. The admin will choose the winner.' : 'There is a tie for first place.'
  if (e.phase === 'finalized') status = e.winner?.id === id ? 'You won the election!' : `The election was won by ${e.winner?.name}.`
  if (c.disqualified && e.phase !== 'finalized') status = 'You have been disqualified by the admin. Votes for you no longer count and you cannot win.'

  return (
    <Card title="My candidacy">
      <div className="candidate-panel">
        <div>
          <span className="badge candidate">Candidate #{c.id.toString()}</span>
          {c.disqualified && <span className="badge danger">Disqualified</span>}
          <div className="cand-title">
            <Avatar name={c.name} id={c.id} />
            <h3>{c.name}</h3>
          </div>
          <p className="manifesto">{c.manifesto}</p>
        </div>
        <div className="stats">
          <div><span className="muted">My votes</span><strong>{c.voteCount.toString()}</strong></div>
          <div><span className="muted">Rank</span><strong>{e.votingStartTime && !c.disqualified ? `${rank} of ${ranked.length}` : '–'}</strong></div>
          <div><span className="muted">Total votes</span><strong>{total.toString()}</strong></div>
        </div>
      </div>
      <p className={`alert ${e.winner?.id === id ? 'ok' : c.disqualified ? 'error' : 'info'}`}>{status}</p>
    </Card>
  )
}

function Ballot({ e, me }: { e: Election; me: Me }) {
  const tx = useTx()
  const [picked, setChoice] = useState<bigint | null>(null)
  // drop the choice if that candidate got disqualified meanwhile
  const choice = e.candidates.some((c) => c.id === picked && !c.disqualified) ? picked : null
  const canVote = e.phase === 'voting' && !me.voted && !me.blacklisted
  const showVotes = e.votingStartTime !== 0
  const total = e.candidates.reduce((s, c) => s + c.voteCount, 0n)

  let note = ''
  if (e.phase === 'applications-open' || e.phase === 'applications-closed') note = 'Voting has not started yet. Here are the candidates so far.'
  else if (me.blacklisted) note = 'You are blacklisted and cannot vote.'
  else if (me.voted) note = 'Thanks, your vote has been recorded.'
  else if (e.phase !== 'voting') note = 'Voting is over.'

  return (
    <Card title={e.phase === 'finalized' ? 'Results' : 'Ballot'}>
      {note && <p className="muted">{note}</p>}
      {e.candidates.length === 0 ? (
        <p className="muted">No candidates yet.</p>
      ) : (
        <ul className="candidates">
          {e.candidates.map((c) => {
            const pct = total > 0n ? Number((c.voteCount * 100n) / total) : 0
            const pickable = canVote && !c.disqualified
            return (
              <li
                key={c.id.toString()}
                className={`${choice === c.id ? 'selected' : ''} ${e.winner?.id === c.id ? 'winner' : ''} ${pickable ? 'selectable' : ''} ${c.disqualified ? 'disqualified' : ''}`}
                onClick={() => pickable && setChoice(c.id)}
              >
                <div className="cand-head">
                  {canVote && <input type="radio" name="ballot" disabled={!pickable} checked={choice === c.id} onChange={() => setChoice(c.id)} />}
                  <Avatar name={c.name} id={c.id} />
                  <strong>{c.name}</strong>
                  {c.disqualified && <span className="badge danger">Disqualified</span>}
                  <span className="mono small" title={c.wallet}>{shortAddress(c.wallet)}</span>
                  {showVotes && <span className="votes">{c.voteCount.toString()} {c.voteCount === 1n ? 'vote' : 'votes'}</span>}
                  {e.winner?.id === c.id && <span className="badge winner">Winner</span>}
                </div>
                <p className="manifesto">{c.manifesto}</p>
                {showVotes && <div className="bar"><span style={{ width: `${pct}%` }} /></div>}
              </li>
            )
          })}
        </ul>
      )}
      {canVote && (
        <button
          disabled={choice === null || tx.pending !== null}
          onClick={() => choice !== null && tx.send('Vote', { ...electionContract, functionName: 'vote', args: [choice] })}
        >
          {choice === null ? 'Choose a candidate' : `Cast vote for ${e.candidates.find((c) => c.id === choice)?.name}`}
        </button>
      )}
      {e.phase === 'voting-ended' && (
        <button className="secondary" disabled={tx.pending !== null} onClick={() => tx.send('Finalize election', { ...electionContract, functionName: 'finalizeElection' })}>
          Finalize election
        </button>
      )}
      <TxStatus tx={tx} />
    </Card>
  )
}
