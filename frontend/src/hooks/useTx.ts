import { useState } from 'react'
import { useConfig, useWriteContract } from 'wagmi'
import { waitForTransactionReceipt } from 'wagmi/actions'
import { useQueryClient } from '@tanstack/react-query'
import { BaseError, ContractFunctionRevertedError } from 'viem'

/** Turn a viem/wagmi error into a short message, preferring the contract's revert reason. */
export function errorMessage(err: unknown): string {
  if (err instanceof BaseError) {
    const revert = err.walk((e) => e instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError && revert.reason) {
      return revert.reason
    }
    return err.shortMessage
  }
  return err instanceof Error ? err.message : String(err)
}

export function useTx() {
  const config = useConfig()
  const queryClient = useQueryClient()
  const { mutateAsync } = useWriteContract()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function send(
    label: string,
    // `value` is widened so payable calls type-check through this generic wrapper.
    request: Omit<Parameters<typeof mutateAsync>[0], 'value'> & { value?: bigint },
  ): Promise<boolean> {
    setPending(label)
    setError(null)
    setSuccess(null)
    try {
      const hash = await mutateAsync(request as Parameters<typeof mutateAsync>[0])
      const receipt = await waitForTransactionReceipt(config, { hash })
      if (receipt.status !== 'success') throw new Error('Transaction reverted')
      setSuccess(`${label}: done`)
      await queryClient.invalidateQueries()
      return true
    } catch (err) {
      setError(`${label}: ${errorMessage(err)}`)
      return false
    } finally {
      setPending(null)
    }
  }

  return { send, pending, error, success, clear: () => (setError(null), setSuccess(null)) }
}
