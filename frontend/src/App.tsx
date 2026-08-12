import {
  useAccount,
  useConnect,
  useDisconnect,
  useReadContract,
} from 'wagmi'
import { injected } from 'wagmi/connectors'

import {
  CONTRACT_ADDRESS,
  STUDENT_ELECTION_ABI,
} from './contract'

function App() {
  const { address, isConnected, chain } = useAccount()
  const { connect } = useConnect()
  const { disconnect } = useDisconnect()

  const {
    data: isStudent,
    isLoading,
    isError,
  } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: STUDENT_ELECTION_ABI,
    functionName: 'isStudent',
    args: address ? [address] : undefined,
  })

  const handleConnect = () => {
    connect({
      connector: injected(),
    })
  }

  return (
    <div>
      <h1>Student Election</h1>

      {!isConnected ? (
        <button onClick={handleConnect}>
          Connect MetaMask
        </button>
      ) : (
        <>
          <p>Wallet: {address}</p>
          <p>Network: {chain?.name}</p>

          <hr />

          <h2>Student Status</h2>

          {isLoading && <p>Checking...</p>}

          {isError && (
            <p>Unable to read student status.</p>
          )}

          {!isLoading && !isError && isStudent && (
            <p>✅ Registered Student</p>
          )}

          {!isLoading && !isError && !isStudent && (
            <p>❌ Not a registered student</p>
          )}

          <button onClick={() => disconnect()}>
            Disconnect
          </button>
        </>
      )}
    </div>
  )
}

export default App