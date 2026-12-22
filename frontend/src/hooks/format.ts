import { formatEther } from 'viem'

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`
export const eth = (wei: bigint) => `${formatEther(wei)} ETH`
