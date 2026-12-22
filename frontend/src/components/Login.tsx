import { useState } from 'react'
import { useConfig, useConnect, useConnection, useConnectors, useSwitchChain } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { checkRole, type Role } from '../hooks/roles.ts'
import { errorMessage } from '../hooks/useTx.ts'

export function Login({ onLogin }: { onLogin: (role: Role) => void }) {
  const config = useConfig()
  const connection = useConnection()
  const connectors = useConnectors()
  const { mutateAsync: connectAsync } = useConnect()
  const { mutateAsync: switchChainAsync } = useSwitchChain()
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
    <div className="login">
      <h1>Student Election</h1>
      <p className="muted">
        Sign in with your MetaMask wallet. Your role is checked on the blockchain.
      </p>

      <div className="login-options">
        <button className="login-card" disabled={busy !== null} onClick={() => login('admin')}>
          <span className="login-title">Login as Admin</span>
          <span className="muted">
            Register students, manage eligibility, run the election
          </span>
          {busy === 'admin' && <span className="muted">Checking wallet…</span>}
        </button>
        <button className="login-card" disabled={busy !== null} onClick={() => login('student')}>
          <span className="login-title">Login as Student</span>
          <span className="muted">
            Apply as a candidate, vote, and see results
          </span>
          {busy === 'student' && <span className="muted">Checking wallet…</span>}
        </button>
      </div>

      {connection.address && (
        <p className="muted small">Connected wallet: {connection.address}</p>
      )}
      {error && <p className="alert error">{error}</p>}
    </div>
  )
}
