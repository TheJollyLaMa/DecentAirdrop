<div align="center">
    <img src="./assets/SecretPyramid.png" alt="Ommm" width="100" height="100">
    <img src="./assets/metamask.png" alt="MetaMask Logo" width="100" height="100">
    <img src="./assets/Ommm.png" alt="Ommm" width="100" height="100">
    <img src="./assets/metamask.png" alt="MetaMask Logo" width="100" height="100">
    <img src="./assets/SecretPyramid.png" alt="Ommm" width="100" height="100">

</div>

<div align="center">
    <h1>Decent Airdrop DApp</h1>
    <h3>Effortless & Decentralized Airdrops on Base</h3>
    <p><a href="https://thejollylama.github.io/DecentAirdrop/"><strong>🪂 Open the app</strong></a></p>
</div>

<div align="center">
    <img width="180" alt="Decent Airdrop neon wheel" src="./assets/umbrella_transparent.png">
</div>

---

## 🌟 **Project Description**

**Decent Airdrop DApp** prepares same-chain native/ERC-20 distributions to multiple recipients. **Every Decent app now runs on Base.** Airdrops send through `DecentAirdropV1` on Base ([`0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961`](https://basescan.org/address/0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961)). The older Optimism, Polygon and MintMe deployments are retired legacy contracts and are not used by the Decent ecosystem. This is not a bridge.

🔹 **Easily distribute tokens** across multiple recipients  
🔹 **Base-first**: Ommm and USDC on Base are the listed tokens  
🔹 **Requests transaction signatures through an EVM wallet**
🔹 **Integrated contract UI for effortless execution**  
🔹 **Decentralized UI hosted on IPFS (soon! 🚀)**  

Use preparation and review before considering a distribution. Wallet integration and tests do not establish contract safety, token compatibility or successful execution.

---

## 🚀 **Features**

✅ **Base-only sending** – the app sends only through the verified Base contract; retired chains are blocked
✅ **Exact Amounts** – Decimal strings, actual token decimals and integer totals; no floating-point transfer amounts
✅ **Custom Token & Native Coin Support** – Airdrop **ERC-20 tokens (Ommm, USDC) or ETH on Base**  
✅ **MetaMask Integration** – Easily connect and execute transactions  
✅ **ENS recipients** – Type `name.eth` instead of `0x…`; names resolve on Ethereum mainnet (read-only) and the review shows `name → address`
✅ **Automatic reconnect** – A wallet that already approved this site (or the Canopy page embedding it) reconnects silently; no pop-up is ever triggered on load. Disconnecting stops it until you connect again
✅ **Airdrop history** – The Admin tab lists this wallet's airdrops; the right rail lists every wallet or ENS name it has dropped to, with one-press re-add
✅ **Agency view** – The contract owner and the wallet behind `decentagency.eth` also see every airdrop ever sent through the contract
✅ **Read-Only Preparation** – No wallet connection request, approvals or transfers from the prepare button

---

## 🏗 **How It Works**
1️⃣ **Connect your MetaMask wallet**  
2️⃣ **Switch your wallet to Base**
3️⃣ **Add Token** for each additional asset. Amounts are **per wallet**: 1 Ommm and 2 USDC to two wallets costs 2 Ommm and 4 USDC plus gas. ETH is optional.
4️⃣ **Add Wallet** for each additional recipient. Enter a public campaign name.
5️⃣ **Prepare only** checks totals without transactions. **Review and send airdrop** opens a review inside the app, including in Canopy. Check the recipients, totals and addresses before confirming. Token approvals may require separate wallet prompts before the single distribution transaction.
6️⃣ **Track the transaction in the blockchain explorer**  

---

## 🛠️ **Technologies Used**
- <img src="https://bafybeicft2vkf4jfqex4j2xjr5t2yzrdlticyboc2gbf325ztjqpv5ng24.ipfs.w3s.link/MetaMaskFox.png" alt="MetaMask Logo" width="20" height="20"> **MetaMask**
- <img src="https://bafybeicpv5ao6nyxhdln45jrd4gslyhrsagq72vvzmdpb2tsbm2vkz5jc4.ipfs.w3s.link/solidity.png" alt="Solidity Logo" width="20" height="20"> **Solidity Smart Contracts**
- <img src="https://bafybeie7l66frjp4im2xrsd3wxlhwcve4bxuxqrvs6i3a33untc6mwwkgm.ipfs.w3s.link/node_logo.png" alt="Node Logo" width="20" height="20"> **Node.js**
- <img src="https://bafybeidxx2mbmne45dqr5c572ynzly6asn7qns6uvdyhak7576nygcu4ym.ipfs.w3s.link/IPFS_Logo.png" alt="IPFS Logo" width="20" height="20"> **IPFS**
- <img src="https://bafybeigr6ri2ythjbciusgjdvimjt74caymflc5ut4rmtrkhcoi2cr53ua.ipfs.w3s.link/DecentSmartHome.png" alt="DecentSmartHome Logo" width="20" height="20"> **Decent Smart Home Ecosystem**

---

## 📅 **Milestones**
### ✅ **Achieved**
- **🚀 `DecentAirdropV1` deployed on Base**  
- **📡 Auto-chain detection & contract selection**  
- **⚡ Integrated Airdrop logic with UI**  
- **🔗 ERC-20 Token Approval System**  
- **🎨 Beautiful and Intuitive UI/UX**  

### 🚧 **Upcoming**
- **🔗 Decentralized Frontend Hosting via IPFS**  
- **🛠 DAO & Community Airdrop Modes**  
- **📈 Advanced Analytics & Airdrop Tracking**  

---

## 🔗 **Blockchain Contract Addresses**
| Network | Contract Address |
|---------|----------------|
| **Base** (current home) | [`0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961`](https://basescan.org/address/0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961) |
| Ethereum | Not deployed; sending blocked |
| Optimism (legacy, retired) | `0x48Fa7CC60950783820c22392c6F9127cd4eA30f9` |
| Polygon (legacy, retired) | `0x64717B442c6ff1F2f71da09e11ABa7946EE4C5FD` |
| MintMe (legacy, retired) | `0x5436865bF0aC7470d16C14f6B6E6e0F59333A5c9` |

### Readiness and validation

Run `npm test` for exact six-/18-decimal amounts, ABI argument shape, invalid input,
overflow, duplicate rows and the Base deployment gate. Sender regressions use
synthetic DOM/wallet/provider doubles to verify prepare-only has no transaction
side effects, deployment/account guards, cancellation, exact approvals/arguments,
simulation failure and confirmed-versus-reverted receipts. They do not prove
compatibility with deployed bytecode or a real wallet.
Serve the static site over
HTTP to exercise the browser UI; its global ethers API remains v5.

Preparation performs read-only network/token-decimal queries. It is not a
transaction simulation, does not reserve balances and cannot guarantee later
execution. Sending checks bytecode, balances, account/network, then asks for
confirmation. ERC-20 approvals may require a zero-reset followed by approval;
those are separate transactions. Simulation/gas estimation follows approvals.
A failed/cancelled send can leave earlier approvals in place: inspect and revoke
allowances as needed. Gas is additional. Fee-on-transfer/rebasing tokens and
nonstandard contracts require separate compatibility testing.

**History.** `data/airdrop-history.json` is a committed snapshot of every
`NativeAirdropSent` / `TokenAirdropSent` event up to its `toBlock`. Public Base RPCs cannot
serve old `eth_getLogs` ranges, so the browser loads the snapshot and scans only the blocks after
it (the wallet's provider first, then public RPCs), caching settled blocks in
`localStorage`. The Agency view is read-only public data; it grants no contract authority.
The **Refresh airdrop history** workflow (daily, or run it by hand) continues the snapshot from
its `toBlock` with public RPCs, commits it when airdrops or roughly two days of blocks are new,
and redeploys Pages. Locally: `node scripts/build-airdrop-history.mjs` (set `BASE_RPC_URL` to
use your own RPC). A rebuild from the deploy block needs an archive-capable RPC:
`BASE_RPC_URL=<your archive RPC> node scripts/build-airdrop-history.mjs --full`
(or `--logs events.json --to-block N` with logs fetched elsewhere).
ENS names are stored next to the addresses you sent to, in this browser only.

**Base contract:** `contracts/DecentAirdropV1.sol` (source in this repo) is a pass-through
airdrop with the same `sendAirdrop` ABI and events the app already used. Tokens move
straight from the sender to each recipient with `transferFrom`, native coin is split
exactly, and nothing is held by the contract. Any asset forced into it can be recovered
by the owner, decentagency.eth (A Decent Agency prototype policy).
`npm test` compiles it and runs local contract tests. Deployment receipt and runtime
code hash: [`data/deployment.json`](data/deployment.json). `scripts/deploy-base.mjs`
simulates a deployment against live Base state by default; `--broadcast` deploys.

### Reuse decision

Need: precision-safe distribution inputs compatible with the existing
`sendAirdrop` ABI. Adapted the integer scaling approach in DecentBusking
`scripts/payroll.js` (`normalizeAmount` / `amountToUnits`), committed donor
`ab7c1dd4a25479d0b8351e42b17b8fac6c7c0221`. No donor license file was identified
at that commit; no donor module was vendored. The mathematical decimal-scaling
approach is independently implemented here under the receiver's existing
license and attribution. Unlike payroll's fixed ledger precision, this
receiver reads each token's decimals and rejects unsupported precision instead
of rounding. Receiver: `scripts/airdrop-plan.mjs`, tested with `npm test`.
Existing Airdrop ABI and browser UI were adapted, not replaced with a new
contract or framework. Search scope: Canopy leads, Busking payroll, current
Airdrop main and its open failure issue; not a whole-library inventory.

---

## 🤝 **Contributing**
We **welcome contributions!** If you’d like to add features or improve the project, follow these steps:
1️⃣ Fork the repo  
2️⃣ Create a feature branch  
3️⃣ Submit a pull request  

---

## 📞 **Contact**
📩 **Email:** [decentairdrop@protonmail.com](mailto:decentairdrop@protonmail.com)  
🌐 **Website:** [thejollylama.github.io/DecentAirdrop](https://thejollylama.github.io/DecentAirdrop/)

---

<div align="center">
    <img src="./assets/SecretPyramid.png" alt="Ommm" width="100" height="100">
    <img src="./metamask.png" alt="MetaMask Logo" width="100" height="100">
    <img src="./assets/Ommm.png" alt="Ommm" width="100" height="100">
    <img src="./metamask.png" alt="MetaMask Logo" width="100" height="100">
    <img src="./assets/SecretPyramid.png" alt="Ommm" width="100" height="100">
    <br>
    Keep Your Transactions **Decent**!
</div>

## Local DecentHeader integration

`index.html` now uses one themed native DecentHeader with click-only wallet
connect/disconnect, explicit Pinata/Kubo connection checks and project About.
No DBusk widget. Wallet display/network readers and guarded sending reuse
`DecentHead.getWallet()`'s chosen raw provider; sending from this entry never
makes a second account request. Disconnect/account/network changes require
recipient/network review again. Existing prepare-only mode, unsupported/
undeployed-network gates, bytecode/balance/allowance checks and simulation/
confirmed-receipt semantics remain intact; no chain is guessed.

Reuse/adapt: DecentHead 2.1.0 (`767d80de43c00576516d18eb82b35020bf2c2cd3`)
`js/main.js:DecentHead`, `js/wallet.js:WalletSession`, `Header.js`,
`Header/{WalletConnect,IPFSControls,IPFSStatus,AboutModal}.js`, with the exact
`docs/ADOPTING.md` manifest and LICENSE/NOTICE/artwork/ethers attribution in
`vendor/decent-head/2.1.0`. `provenance.json` records adaptations.
Important incompatibility: the existing browser ethers v5 remains untouched;
header v6 runs through module-local CommonJS exports wrapping unchanged donor
UMD bytes. Nullable chain guards observe rather than switch; CSS clips animated
horizontal orbit paint at 375px.

Explicit connectivity (`IPFSSession.verifyConnection()` and the
verify-provider control) is now upstream in 2.1.0.
Selection/credentials are not a verified connection; authentication/version
readiness is not recipient-list backup, upload permission, retention or rewards.
All app backup/replication/reward capabilities and generic upload/pinning
controls remain unavailable. Credentials stay header-session only.

**About and Supporter token.** The About modal walks through four illustrated
steps (ⓘ for details, no dropdowns). DecentAirdrop has no Supporter token yet
([#11](https://github.com/TheJollyLaMa/DecentAirdrop/issues/11)), so its header
shows a "Supporter token coming soon" slot. Once the token is listed on
DecentSupporterListings, set
`supporterDnft: { tokenId: '…', listingId: '…' }` in `decent-head.config.js`;
the About then shows the token and a one-press Buy 1 in USDC on Base.
Canopy curated leads and relevant receiving worktrees/issues/PRs were inspected
read-only; guarded saved send-flow work was integrated rather than reset.

Validation: `npm test` retains send/prepare/amount tests and adds connected-header
reuse and disconnected-session refusal plus pinned-provider tests.
`node scripts/header-browser-smoke.mjs` with an existing `PLAYWRIGHT_MODULE`
covers the actual entry at 375px, rejection/lifecycle, known/unknown networks,
v5 isolation, unconfigured/401/network/Pinata/Kubo probes without uploads,
and About Escape/focus. Browser wallet/provider responses are synthetic;
helpers self-stop. No funds, deployment, announcements or router changes.

Bounded recovery validation (2026-11-08): preserved the saved precision/send
implementation, including exact BigInt/token-major ABI amounts and all original
15 precision/send regressions (30 total tests with header/provider additions).
Final `npm test` passes **31 tests**, including an added account-change-during-
allowance-read regression that refuses approval and transfer. Existing chain,
bytecode, balance, exact-approval, simulation/gas-estimation and successful-
receipt gates remain intact. The actual header entry makes no redundant wallet
connection request; preparatory queries are explicit and read-only.

The persisted `scripts/header-browser-smoke.mjs` tests the actual `index.html`
at 375px: inert mount/no wallet RPC, prepare-only, no-code/unsupported/Base
send refusal, rejection/connect/account/network/disconnect, isolated ethers-v5,
provider unconfigured/HTTP401/network/Pinata-ready/Kubo-ready, unavailable IPFS
host actions before and after verification, no upload/pin/sign/switch request,
custom About keyboard open/Tab/Escape/focus and dialog bounds. Token/balance
loads now wait for a connected header session (silently reused when the wallet already
approved this site); disconnect clears stale network,
token, summary and history displays. Changed-session token responses are
discarded. No automatic approval or transfer was introduced.

Run `npm test` and
`PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node scripts/header-browser-smoke.mjs`
from this worktree, then `git diff --check`. Browser tests self-start and close
a bounded loopback server, including browser-launch failure. Wallet/provider
responses and legacy ethers are synthetic fixtures; these checks are not live
deployment/provider validation. Node's existing module-type detection warning
does not fail tests; no manifest/dependency churn was needed.
The saved vendor implementation is reused unchanged from accepted
Escrow/Invoice Head `00691c4fe93fd280f5aec780bdc4fac651bfcdb1` plus explicitly
uncommitted shared `IPFSSession.verifyConnection`/`IPFSControls` additions.
Provenance tests verify unchanged upstream manifest files, exact module-local
donor UMD wrapper and shared probe/UI hashes. The bounded reuse scope covered
Canopy's Airdrop lead, saved receiver source/tests/worktree, accepted header
adaptation and current Airdrop issues/PRs; no open PR was found. The historical
send/album and Supporter issues do not establish a deployed integration.
Backup/replication/rewards remain unavailable; no radio, router changes,
deployment, fund movement or publication occurred.

## License

Code: [Apache-2.0](LICENSE) · Art and docs: [CC BY 4.0](LICENSES/CC-BY-4.0.txt) · Please keep the [NOTICE](NOTICE) and give The Jolly LaMa / A Decent Agency a head nod when you reuse this work.
Support the work with a [Supporter DNFT](https://thejollylama.github.io/DecentMarket/).


## Link previews

Public entry pages include static Open Graph and Twitter large-image metadata,
with an absolute HTTPS image URL. The 1200 x 630 JPEG at
`assets/social-preview.jpg` previews this public website without a connected wallet.
Keep the image in the deployed artifact when changing the build. After updating
it, check the raw HTML and image response as a crawler; Discord and other services
may cache earlier previews. ENS/IPFS snapshots need a separate site publication;
metadata alone does not update an existing immutable snapshot.
