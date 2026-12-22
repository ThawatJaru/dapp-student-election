# Student Council Election dApp

![Student Council Election Portal](docs/cover.png)

A blockchain voting system for student council elections. An admin manages the student register and runs the election, students apply as candidates and vote, and every result is recorded on Ethereum, so nobody can change the outcome after the fact.

**Live contract (Sepolia testnet):** [`0xd0dc49c5470258fac85381260ccca22859cdb66f`](https://sepolia.etherscan.io/address/0xd0dc49c5470258fac85381260ccca22859cdb66f#code)

---

## Features

- **Wallet login with roles.** "Login as Admin" and "Login as Student" connect MetaMask and check the role on-chain. Wallets without that role are turned away.
- **Admin dashboard.** Register students, activate or deactivate them, whitelist them to run, set eligibility scores, blacklist, start voting, finalize, break ties and withdraw fees.
- **Student dashboard.** Shows eligibility status, an application form to run as a candidate, the ballot with a live countdown, and results.
- **Candidate view.** Students who applied get a "My candidacy" panel with their votes, rank and outcome.
- **Disqualification.** Blacklisting a candidate removes them from the race. Votes for them are rejected and they can't win.
- **Private choices.** The contract records *that* a student voted, never *who* they voted for.
- **Tie handling.** If the top candidates tie, the admin picks the winner from the tied candidates.

## Screenshots

| Login | Admin dashboard |
|---|---|
| ![Login](docs/login.png) | ![Admin dashboard](docs/admin-dashboard.png) |

| Student / candidate view | Disqualified candidate |
|---|---|
| ![Student dashboard](docs/student-dashboard.png) | ![Disqualified candidate](docs/disqualified-candidate.png) |

## How an election works

1. **Register.** The admin registers student wallets, whitelists those allowed to run, and gives them an eligibility score.
2. **Apply.** Eligible students (whitelisted, score above 50, not blacklisted) apply with a name and manifesto and pay a 0.01 ETH fee. Up to 5 candidates.
3. **Vote.** The admin starts voting, which also closes applications. Every registered student gets one vote during a 15-minute window.
4. **Results.** After voting ends, anyone can finalize. The candidate with the most votes wins; on a tie the admin chooses among the tied candidates.

## Roles

| Role | Who | Can do |
|---|---|---|
| Admin | The wallet that deployed the contract | Manage students, start voting, resolve ties, withdraw fees |
| Student | Any wallet the admin registered | Vote once, apply as candidate if eligible, finalize after voting |
| Candidate | A student who applied | Everything a student can, plus a candidacy panel |

## Tech stack

- **Smart contract:** Solidity 0.8.28, Hardhat 3, Foundry-style tests (`forge-std`)
- **Frontend:** React 19, TypeScript, Vite, wagmi 3, viem
- **Network:** Ethereum Sepolia testnet, MetaMask

## Project structure

```
contracts/student_election.sol   Election contract
test/student_election.t.sol      Solidity tests
scripts/deploy.ts                Deploy script (Sepolia)
frontend/src/
  App.tsx                        Login gate, header, footer
  components/                    Login, AdminDashboard, StudentDashboard, UI pieces
  hooks/                         Election state, transactions, roles
  contract.ts                    Contract address + ABI
```

## Getting started

### Prerequisites

- Node.js 22+
- MetaMask with some Sepolia ETH (from a faucet such as [Google Cloud's](https://cloud.google.com/application/web3/faucet/ethereum/sepolia))

### Run the tests

```shell
npm install
npx hardhat test solidity
```

### Deploy the contract

The deploying wallet becomes the election admin.

```shell
npx hardhat keystore set SEPOLIA_RPC_URL      # e.g. https://ethereum-sepolia-rpc.publicnode.com
npx hardhat keystore set SEPOLIA_PRIVATE_KEY  # 0x... private key of the admin wallet
npx hardhat compile
npx hardhat run scripts/deploy.ts --network sepolia
```

### Run the frontend

```shell
cd frontend
npm install
cp .env.example .env.local
```

Fill in `frontend/.env.local`:

```
VITE_CONTRACT_ADDRESS=0x...   # address printed by the deploy step
VITE_SEPOLIA_RPC_URL=         # optional, defaults to a public RPC
```

Then start it:

```shell
npm run dev
```

> Never put a private key in `.env.local`. Anything starting with `VITE_` is bundled into the website.

## Election rules (fixed in the contract)

| Rule | Value |
|---|---|
| Max candidates | 5 |
| Eligibility score needed | more than 50 (out of 100) |
| Application fee | 0.01 ETH |
| Voting window | 15 minutes |

## Limitations

- One election per deployment. Running another election means deploying a new contract.
- Vote choices are hidden in the app and the contract's events, but a determined person can still decode a vote from the raw transaction on Etherscan. Fully anonymous voting would need zero-knowledge proofs.
- This runs on a testnet for demonstration. It has not been audited.

## License

MIT
