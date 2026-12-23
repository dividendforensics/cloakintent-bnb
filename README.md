# CloakIntent BNB

**Confidential Cross-Chain Solver Intents & AI Agent Policy Firewall for BNB Chain**  
Built fresh for the **BNB Chain Privacy Hackathon** (HackQuest · **NEAR Intents Track**, `$10,000` track / `$65,000` pool).

- **Live Demo:** https://dividendforensics.github.io/cloakintent-bnb/
- **GitHub Repo:** https://github.com/dividendforensics/cloakintent-bnb
- **Submission Pack:** [`docs/MUSE-SUBMISSION-PACK.md`](docs/MUSE-SUBMISSION-PACK.md)

## Why It Stands Out
1. **Official NEAR 1Click SDK & Live API:** Integrates `@defuse-protocol/one-click-sdk-typescript@0.1.26` fetching real-time cross-chain tokens (`235+` tokens / `16` BSC assets) and live dry-run solver quotes from `https://1click.chaindefuser.com/v0/quote` with zero API key needed (and passes through authenticated `basic` / `advanced` Confidential Intent modes when a user provides a bearer token).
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
- Live token discovery and public `dry: true` solver quotes call `https://1click.chaindefuser.com` directly with zero mocks.
- `confidentiality: "basic" | "advanced"` calls the official authenticated endpoint (HTTP 401 is handled transparently when no user auth token is supplied).
- Client-side splitting, jittered deadlines, policy enforcement, WebCrypto Ed25519 signing/verification, Z3 6/6 proofs, and Python differential oracle parity are 100% real and verified.
