import type { Config } from 'wagmi'
import { readContract } from 'wagmi/actions'
import { electionContract } from '../contract.ts'

export type Role = 'admin' | 'student'

export async function checkRole(
  config: Config,
  role: Role,
  address: `0x${string}`,
): Promise<string | null> {
  if (role === 'admin') {
    const admin = await readContract(config, { ...electionContract, functionName: 'admin' })
    return admin.toLowerCase() === address.toLowerCase()
      ? null
      : 'This wallet is not the election admin. Only the wallet that deployed the contract can log in as admin.'
  }
  const isStudent = await readContract(config, {
    ...electionContract,
    functionName: 'isStudent',
    args: [address],
  })
  return isStudent
    ? null
    : 'This wallet is not a registered student, or it has been deactivated. Ask the admin to register it.'
}
