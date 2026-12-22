import { useEffect, useState } from 'react'
import { useBalance, useReadContracts } from 'wagmi'
import { electionContract } from '../contract'

export type Candidate = {
  id: bigint
  wallet: `0x${string}`
  name: string
  manifesto: string
  voteCount: bigint
  disqualified: boolean
}

export type Phase =
  | 'loading'
  | 'applications-open'
  | 'applications-closed'
  | 'voting'
  | 'voting-ended'
  | 'tie'
  | 'finalized'

export const PHASE_LABEL: Record<Phase, string> = {
  loading: 'Loading…',
  'applications-open': 'Applications open',
  'applications-closed': 'Candidate list full, waiting for voting to start',
  voting: 'Voting in progress',
  'voting-ended': 'Voting ended, waiting to be finalized',
  tie: 'Tie, waiting for the admin to pick a winner',
  finalized: 'Election finalized',
}

/** Current time in seconds, ticking every second. */
export function useNow() {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

/** Everything about the election that is the same for every user. */
export function useElection() {
  const now = useNow()
  const { data, isLoading, isError, error } = useReadContracts({
    allowFailure: false,
    contracts: [
      { ...electionContract, functionName: 'admin' },
      { ...electionContract, functionName: 'applicationsClosed' },
      { ...electionContract, functionName: 'votingStartTime' },
      { ...electionContract, functionName: 'votingEndTime' },
      { ...electionContract, functionName: 'electionFinalized' },
      { ...electionContract, functionName: 'tiePendingResolution' },
      { ...electionContract, functionName: 'winnerCandidateId' },
      { ...electionContract, functionName: 'getAllCandidates' },
      { ...electionContract, functionName: 'MAX_CANDIDATES' },
      { ...electionContract, functionName: 'ELIGIBILITY_SCORE' },
      { ...electionContract, functionName: 'APPLICATION_FEE' },
    ],
    query: { refetchInterval: 10_000 },
  })
  const { data: balance } = useBalance({
    address: electionContract.address,
    query: { refetchInterval: 10_000 },
  })

  if (!data) {
    return { ready: false as const, isLoading, isError, error, phase: 'loading' as Phase, now }
  }

  const [
    admin,
    applicationsClosed,
    votingStartTime,
    votingEndTime,
    electionFinalized,
    tiePendingResolution,
    winnerCandidateId,
    candidates,
    maxCandidates,
    eligibilityScore,
    applicationFee,
  ] = data

  const start = Number(votingStartTime)
  const end = Number(votingEndTime)

  let phase: Phase
  if (electionFinalized) phase = 'finalized'
  else if (tiePendingResolution) phase = 'tie'
  else if (start !== 0 && now > end) phase = 'voting-ended'
  else if (start !== 0) phase = 'voting'
  else if (applicationsClosed) phase = 'applications-closed'
  else phase = 'applications-open'

  const list = candidates as readonly Candidate[]
  const eligible = list.filter((c) => !c.disqualified)
  // highest vote count among candidates who are not disqualified
  const maxVotes = eligible.reduce((m, c) => (c.voteCount > m ? c.voteCount : m), 0n)

  return {
    ready: true as const,
    isLoading,
    isError,
    error,
    now,
    phase,
    admin,
    applicationsClosed,
    votingStartTime: start,
    votingEndTime: end,
    secondsLeft: Math.max(0, end - now),
    electionFinalized,
    tiePendingResolution,
    winner: electionFinalized
      ? list.find((c) => c.id === winnerCandidateId)
      : undefined,
    candidates: list,
    maxVotes,
    eligibleCount: eligible.length,
    maxCandidates: Number(maxCandidates),
    eligibilityScore: Number(eligibilityScore),
    applicationFee,
    balance: balance?.value ?? 0n,
  }
}

export type Election = Extract<ReturnType<typeof useElection>, { ready: true }>

export function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
