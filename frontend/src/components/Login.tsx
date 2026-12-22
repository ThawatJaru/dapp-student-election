import { useState } from 'react'
import { useConfig, useConnect, useConnection, useConnectors, useDisconnect, useSwitchChain } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { checkRole, type Role } from '../hooks/roles.ts'
import { errorMessage } from '../hooks/useTx.ts'
import { shortAddress } from '../hooks/format.ts'
import { AdminIcon, BallotIllustration, Crest, StudentIcon } from './art'

export function Login({ onLogin }: { onLogin: (role: Role) => void }) {
  const config = useConfig()
  const connection = useConnection()
  const connectors = useConnectors()
  const { mutateAsync: connectAsync } = useConnect()
  const { mutateAsync: switchChainAsync } = useSwitchChain()
  const { mutate: disconnect } = useDisconnect()
  const [busy, setBusy] = useState<Role | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function login(role: Role) {
    setBusy(role)
    setError(null)
    try {
      let address = connection.address
      let chainId = connection.chainId
      if (!connection.isConnected || !address) {
        const connector = connectors[0]
        if (!connector) throw new Error('No browser wallet found. Install MetaMask and try again.')
        const result = await connectAsync({ connector })
        address = result.accounts[0]
        chainId = result.chainId
      }
      if (chainId !== sepolia.id) {
        await switchChainAsync({ chainId: sepolia.id })
      }
      const problem = await checkRole(config, role, address)
      if (problem) setError(problem)
      else onLogin(role)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="login-page">
      <section className="hero">
        <div className="hero-text">
          <div className="hero-brand">
            <Crest size={56} />
            <div>
              <span className="eyebrow">Student Council</span>
              <span className="hero-school">Election Portal</span>
            </div>
          </div>
          <h1>Your voice, <span className="gold">your vote.</span></h1>
          <p>
            Choose the students who will represent you. Every vote is counted on the
            blockchain, the results can't be changed.
          </p>
          <ol className="how">
            <li><span>1</span>Register with the admin</li>
            <li><span>2</span>Run or pick a candidate</li>
            <li><span>3</span>Vote and see the results</li>
          </ol>
        </div>
        <BallotIllustration />
      </section>

      <section className="login-panel">
        <h2>Sign in</h2>
        <p className="muted">Use your MetaMask wallet</p>

        <div className="login-options">
          <button className="login-card admin" disabled={busy !== null} onClick={() => login('admin')}>
            <AdminIcon />
            <span className="login-text">
              <span className="login-title">Login as Admin</span>
              <span className="muted">Register students, manage eligibility, run the election</span>
              {busy === 'admin' && <span className="checking">Checking wallet…</span>}
            </span>
            <span className="arrow" aria-hidden="true">→</span>
          </button>
          <button className="login-card student" disabled={busy !== null} onClick={() => login('student')}>
            <StudentIcon />
            <span className="login-text">
              <span className="login-title">Login as Student</span>
              <span className="muted">Apply as a candidate, vote, and see results</span>
              {busy === 'student' && <span className="checking">Checking wallet…</span>}
            </span>
            <span className="arrow" aria-hidden="true">→</span>
          </button>
        </div>

        {connection.address && (
          <div className="connected">
            <span className="muted small">
              Connected wallet: <span className="mono" title={connection.address}>{shortAddress(connection.address)}</span>
            </span>
            <button
              className="secondary"
              disabled={busy !== null}
              onClick={() => {
                setError(null)
                disconnect()
              }}
            >
              Log out
            </button>
          </div>
        )}
        {error && <p className="alert error">{error}</p>}
      </section>
    </div>
  )
}
