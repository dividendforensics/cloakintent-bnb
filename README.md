# CloakIntent BNB v2.0

**Live NEAR Confidential Private Shard Auth · Cross-Chain Solver Intents · AI Agent Policy Firewall for BNB Chain**  
Built fresh for the **BNB Chain Privacy Hackathon** (HackQuest · **NEAR Intents Track**, `$10,000` track / `$65,000` pool).

- **Live Demo:** https://dividendforensics.github.io/cloakintent-bnb/
- **GitHub Repo:** https://github.com/dividendforensics/cloakintent-bnb
- **Submission Pack:** [`docs/MUSE-SUBMISSION-PACK.md`](docs/MUSE-SUBMISSION-PACK.md)

## Why It Stands Out (v2.0 Red-Team Hardened)
1. **Live NEAR Confidential Private Shard Auth (`src/core/nearConfidentialAuth.ts`):** Queries live `intents.near::current_salt` on NEAR Mainnet RPC, constructs the exact 32-byte `VersionedNonce` (`0x5628f6c6` + `0x00` + `salt` + LE nanosecond `deadline`/`start_time` + 7B random), signs an empty ownership intent via `viem` ERC-191 (`v: 27/28 → 0/1`, Base58), authenticates live at `POST /v0/auth/authenticate` (`HTTP 201`, 900s JWT discarded in memory — zero secrets stored), and reads live `GET /v0/account/balances` (`HTTP 200`) on the NEAR Confidential Private Shard!
2. **Official NEAR 1Click SDK & Live API:** Integrates `@defuse-protocol/one-click-sdk-typescript@0.1.26` fetching real-time cross-chain tokens (`235+` tokens / `16` BSC assets) and live dry-run solver quotes from `https://1click.chaindefuser.com/v0/quote` (and accepts optional Partner JWT via `X-API-Key` for authenticated `basic` / `advanced` confidential swap quotes).
2. **Confidential Multi-Hop Split Engine (`src/core/cloakEngine.ts`):** Exact `BigInt` micro-unit splitting (`0` dust leak), jittered solver deadlines for temporal decorrelation, unique replay-protection nonces, and SHA-256 stealth destination commitments.
3. **Deterministic AI Agent Policy Firewall:** Blocks compromised or prompt-injected agent proposals before signing — `POLICY_BUDGET_EXCEEDED`, `POLICY_SLIPPAGE_EXCEEDED` (MEV sandwich shield), `POLICY_REPLAY_NONCE_BLOCKED`, and `POLICY_RECIPIENT_UNAUTHORIZED`.
4. **Live WebCrypto Ed25519 NEP-413 Envelope:** Signs and verifies canonical intent envelopes directly in the browser (plus optional MetaMask EIP-191 signer) and detects even a `+1 USDT` forgery instantaneously.
5. **Formal Verification & Cross-Language Parity:**
   - **Z3 SMT Solver:** `6/6 PROVED (UNSAT)` (`verification/z3-proof-report.json`)
   - **Independent Python Differential Oracle:** `CROSS_LANGUAGE_MATCH (TS === PYTHON)` (`verification/differential-oracle-report.json`)
   - **Property-Based Fuzzing:** `fast-check` 200-run conservation, deadline spread, and slippage floor tests (`tests/cloakEngine.test.ts`).

## Local Commands
```bash
npm install
npm run typecheck
npm test
npm run build
```

## Honest Disclosure
- Live NEAR Mainnet `intents.near::current_salt` RPC query, live `POST /v0/auth/authenticate` (`HTTP 201`), live Confidential Private Shard `GET /v0/account/balances` (`HTTP 200`), live token discovery (`235+` assets), and public `dry: true` solver quotes call production NEAR/1Click endpoints directly with zero mocks.
- Per official NEAR Intents docs, `confidentiality: "basic" | "advanced"` on `POST /v0/quote` requires a separate **Partner JWT (`X-API-Key`)** from `partners.near-intents.org` (distinct from the end-user User-Session JWT returned by `/v0/auth/authenticate`), and `GET /v0/account/history` is invite-only (`HTTP 403`). Our UI transparently distinguishes both JWT types and passes any user-supplied Partner JWT via `X-API-Key`.
- Client-side splitting, jittered deadlines, policy enforcement, WebCrypto Ed25519 signing/verification, Z3 6/6 proofs, and Python differential oracle parity are 100% real and verified.
