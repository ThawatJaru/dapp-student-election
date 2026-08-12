export const CONTRACT_ADDRESS =
  '0x57669bD65CE0e94eb936825962E47b91B1c383fD' as const

export const STUDENT_ELECTION_ABI = [
  {
    type: 'function',
    name: 'isStudent',
    stateMutability: 'view',
    inputs: [
      {
        name: '',
        type: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'bool',
      },
    ],
  },
] as const