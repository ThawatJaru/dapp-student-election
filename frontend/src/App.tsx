import { useEffect, useState } from 'react'
import { useConfig, useConnection, useDisconnect, useSwitchChain } from 'wagmi'
import { sepolia } from 'wagmi/chains'

import { Login } from './components/Login.tsx'
import { checkRole, type Role } from './hooks/roles'
import { AdminDashboard } from './components/AdminDashboard.tsx'
import { StudentDashboard } from './components/StudentDashboard.tsx'
import { shortAddress } from './hooks/format.ts'

const ROLE_KEY = 'student-election-role'

function App() {
  const config = useConfig()
  const { address, isConnected, chainId } = useConnection()
  const { mutate: disconnect } = useDisconnect()
  const { mutate: switchChain } = useSwitchChain()
  const [role, setRole] = useState<Role | null>(
    () => sessionStorage.getItem(ROLE_KEY) as Role | null,
  )
  const [roleError, setRoleError] = useState<string | null>(null)

  const login = (r: Role) => {
    sessionStorage.setItem(ROLE_KEY, r)
    setRoleError(null)
    setRole(r)
  }
  const logout = () => {
    sessionStorage.removeItem(ROLE_KEY)
    setRole(null)
    setRoleError(null)
    disconnect()
  }

  // Re-check the role whenever the wallet account changes (e.g. switched in MetaMask).
  useEffect(() => {
    if (!role || !address || chainId !== sepolia.id) return
    let cancelled = false
    checkRole(config, role, address)
      .then((problem) => {
        if (!cancelled) setRoleError(problem)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [config, role, address, chainId])

  if (!role || !isConnected || !address) {
    return <Login onLogin={login} />
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Student Election</div>
        <div className="topbar-right">
          <span className={`badge ${role}`}>{role === 'admin' ? 'Admin' : 'Student'}</span>
          <span className="mono" title={address}>{shortAddress(address)}</span>
          <button className="secondary" onClick={logout}>Log out</button>
        </div>
      </header>

      {chainId !== sepolia.id ? (
        <div className="alert error">
          Your wallet is on the wrong network.{' '}
          <button onClick={() => switchChain({ chainId: sepolia.id })}>Switch to Sepolia</button>
        </div>
      ) : roleError ? (
        <div className="alert error">
          {roleError} <button onClick={logout}>Back to login</button>
        </div>
      ) : role === 'admin' ? (
        <AdminDashboard />
      ) : (
        <StudentDashboard address={address} />
      )}
    </div>
  )
}

export default App
