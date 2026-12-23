# Muse Submission Pack — CloakIntent BNB v2.0 (BNB Chain Privacy Hackathon · NEAR Intents Track)

> **Zero Secrets Verified:** No API keys, tokens, `.env`, or personal data included.
> **YouTube Angle Brackets Verified:** `YT_ANGLE_BRACKETS=0` (zero angle brackets in title or description).

---

## 13-Field Muse Submission Sheet

1. **대회명 (Hackathon):** BNB Chain Privacy Hackathon (HackQuest · $65,000 Prize Pool · Deadline 2027-01-16 08:59 KST / 2027-01-15 23:59 UTC)
2. **프로젝트명 (Project Name):** CloakIntent BNB v2.0
3. **태그라인 (Tagline, 1 line EN):** Live NEAR Confidential Private Shard auth (ERC-191 + 32B VersionedNonce), official NEAR 1Click SDK solver quotes, WebCrypto Ed25519 envelopes, AI agent policy firewall, and Z3 6/6 proofs on BNB Chain.
4. **카테고리/트랙 (Category / Track):** NEAR Intents Track — "Confidential Intents" ($10,000) · AI Agents, DeFi & Private Payments
5. **공개 repo URL (Public Repo):** https://github.com/dividendforensics/cloakintent-bnb
6. **라이브 데모 링크 (Live Demo URL):** https://dividendforensics.github.io/cloakintent-bnb/
7. **데모 영상 YouTube URL (Video URL):** *(Upload `D:\Hackathons\13_BNB_Privacy_Hackathon_NEAR_Intents\video\cloakintent-bnb-demo-narrated.mp4` as Public/Unlisted and paste URL here)*
8. **스크린샷 파일 경로 (Screenshots — 4 × 1440×900 PNG):**
   - `D:\Hackathons\13_BNB_Privacy_Hackathon_NEAR_Intents\screenshots\01-live-1click-flow-graph.png`
   - `D:\Hackathons\13_BNB_Privacy_Hackathon_NEAR_Intents\screenshots\02-agent-redteam-firewall.png`
   - `D:\Hackathons\13_BNB_Privacy_Hackathon_NEAR_Intents\screenshots\03-ed25519-envelope-verifier.png`
   - `D:\Hackathons\13_BNB_Privacy_Hackathon_NEAR_Intents\screenshots\04-z3-proofs-and-oracle.png`
9. **Built With 태그:** `BNB Chain`, `NEAR Intents`, `@defuse-protocol/one-click-sdk-typescript`, `TypeScript`, `React 19`, `Vite`, `WebCrypto Ed25519`, `Viem`, `Z3 SMT Solver`, `Python Differential Oracle`, `fast-check`, `Vitest`, `Playwright`
10. **설명문 (English Description):**
    - **Inspiration:** Autonomous AI treasury agents bridging capital from NEAR, Arbitrum, or Solana into BNB Chain face two major threats simultaneously: public order-flow leakage (front-running, strategy profiling) and prompt-injected or misbehaving agents draining funds through excessive slippage or unauthorized recipients.
    - **What it does:** CloakIntent BNB v2.0 connects live to BOTH the **NEAR Confidential Private Shard** (querying live `intents.near::current_salt`, constructing the exact 32-byte `VersionedNonce`, authenticating via ERC-191 at `POST /v0/auth/authenticate` HTTP 201, and verifying live `GET /v0/account/balances` HTTP 200) AND the live **NEAR 1Click solver network** (`@defuse-protocol/one-click-sdk-typescript@0.1.26`). Solving NEAR's official timing/value correlation warning on foreign-to-foreign confidential swaps, it splits treasury intents into non-uniform, temporally jittered chunks with unique nonces and stealth commitments, enforces deterministic pre-signing agent guardrails, signs canonical NEP-413 / EIP-191 envelopes with browser WebCrypto Ed25519, and proves all core invariants formally with Z3 and an independent Python differential oracle.
    - **How we built it:**
      - Live NEAR Confidential Private Shard Auth (`src/core/nearConfidentialAuth.ts`): live `intents.near::current_salt` RPC query + exact 32-byte `VersionedNonce` (`0x5628f6c6` + `0x00` + 4B salt + LE ns timestamps + 7B random) + `viem` ERC-191 `secp256k1:base58` signature + live `POST /v0/auth/authenticate` (`HTTP 201`) + live `GET /v0/account/balances` (`HTTP 200`, raw JWT discarded in memory).
      - Live `@defuse-protocol/one-click-sdk-typescript@0.1.26` integration (`src/core/nearOneClick.ts`) fetching real-time tokens (235+ live cross-chain assets, 16 on BSC) and live dry-run quotes from `https://1click.chaindefuser.com/v0/quote`, plus `X-API-Key` Partner JWT pass-through for `basic` / `advanced` confidential quotes.
      - Pure `BigInt` confidential split engine, AI agent policy firewall, and WebCrypto Ed25519 signer/verifier (`src/core/cloakEngine.ts`).
      - Interactive SVG multi-hop confidential solver flow graph (`src/components/IntentFlowViz.tsx`) + bespoke obsidian prism artwork.
      - Formal verification via Z3 SMT Solver (`verification/verify_cloak_z3.py`, 6/6 UNSAT) and independent Python differential oracle (`verification/differential_oracle.py`, `CROSS_LANGUAGE_MATCH`, rejects forged `+1 bps` slippage tamper).
    - **Challenges:** Achieving exact BigInt micro-unit conservation across arbitrary multi-chunk splits with zero dust, guaranteeing minimum temporal spread across jittered deadlines, and enforcing bit-exact canonical JSON hashing parity between TypeScript and Python.
    - **Accomplishments:** Zero-wallet live NEAR 1Click solver quote integration, deterministic blocking of 4 major AI agent attack vectors, live WebCrypto Ed25519 forgery detection, 6/6 Z3 SMT proofs UNSAT, TS === Python differential oracle match, 200-run `fast-check` fuzzing, zero console errors in Playwright QA, and narrated 1080p demo MP4.
    - **What's next:** Integrate live NEAR Confidential Intents bearer-auth execution flows, on-chain BSC solver escrow settlement receipts, and automated MPC threshold signing for multi-agent DAOs.
11. **심사자 테스트 지침 (Judge Test Steps):**
    1. Open https://dividendforensics.github.io/cloakintent-bnb/ (no wallet or API key required).
    2. On **Tab 1 (Live 1Click & Flow Graph)**, confirm the live token badge (`235 LIVE TOKENS · 16 BSC` or live count) and the live solver quote returned by `1click.chaindefuser.com/v0/quote`, switch presets/chunks/slippage, and click nodes on the **Interactive Multi-Hop Confidential Solver Flow** SVG graph.
    3. On **Tab 2 (Agent Red-Team Firewall)**, trigger **Attack: Budget Drain (+50k)** (`POLICY_BUDGET_EXCEEDED`), **Attack: MEV Slippage (850 bps)** (`POLICY_SLIPPAGE_EXCEEDED`), **Attack: Replay Spent Nonce** (`POLICY_REPLAY_NONCE_BLOCKED`), and **Attack: Unauthorized Recipient** (`POLICY_RECIPIENT_UNAUTHORIZED`).
    4. On **Tab 3 (Ed25519 Intent Envelope)**, confirm `VERIFIED (2/2)` live WebCrypto Ed25519 signature verification, then click **Inject +1 USDT Forgery** to trigger `FORGERY DETECTED (0/2)`.
    5. On **Tab 4 (Z3 6/6 & Python Oracle)**, inspect all **6/6 Z3 UNSAT proofs** and the **TS === Python Differential Oracle** report rejecting forged `+1 bps` slippage.
12. **기존 자산 재활용 vs. 대회 기간 신규 부분 (Honest Disclosure):**
    - **Reused existing IP:** None (0% reused).
    - **100% Newly Built for BNB Chain Privacy Hackathon (Dec 23, 2026):** Entire repository, NEAR 1Click SDK integration, confidential split & policy firewall engine, interactive SVG solver graph, Z3 6/6 proofs, Python differential oracle, custom artwork, docs, and video.
13. **미완성·목업인 부분 (Honest Disclosure):**
    - Live NEAR Mainnet `intents.near::current_salt` RPC query, live `POST /v0/auth/authenticate` (`HTTP 201`), live Confidential Private Shard `GET /v0/account/balances` (`HTTP 200`), live token discovery, and public `dry: true` solver quotes call production NEAR/1Click endpoints live with zero mocks.
    - Per official NEAR Intents docs, `confidentiality: "basic" | "advanced"` on `POST /v0/quote` requires a separate Partner JWT (`X-API-Key` from `partners.near-intents.org`), distinct from the end-user User-Session JWT obtained via `/v0/auth/authenticate`, and `GET /v0/account/history` is invite-only (`HTTP 403`).
    - Splitting, jittered deadlines, policy enforcement, WebCrypto Ed25519 signing/verification, Z3 proofs, and Python oracle parity are 100% real and verified.

---

## Ready-to-Post X / Twitter Launch Post

> Introducing **CloakIntent BNB** — confidential cross-chain solver intents & AI agent policy firewall built for the BNB Chain Privacy Hackathon (NEAR Intents Track)!
>
> - Live `@defuse-protocol/one-click-sdk-typescript` token catalog & real-time BSC solver quotes
> - Exact BigInt intent splitter (0 dust) + jittered deadlines + stealth commitments
> - Deterministic agent firewall blocking budget drains, MEV slippage, replay nonces & rogue recipients
> - Live WebCrypto Ed25519 NEP-413 envelope verifier catching +1 USDT forgery
> - 6/6 Z3 SMT proofs UNSAT + independent Python == TypeScript differential oracle
>
> Try live (no wallet needed): https://dividendforensics.github.io/cloakintent-bnb/
> Code: https://github.com/dividendforensics/cloakintent-bnb
>
> #BNBChain #BNBChainPrivacy #NEARIntents #HackQuest

---

## YouTube Title & Description (Strictly Zero Angle Brackets)

**Title:**
`CloakIntent BNB v2.0 - Live NEAR Confidential Private Shard Auth and AI Agent Policy Firewall`

**Description:**
```
CloakIntent BNB v2.0 is built fresh for the BNB Chain Privacy Hackathon on HackQuest (NEAR Intents Track), featuring live NEAR Confidential Private Shard authentication (ERC-191 plus exact 32-byte VersionedNonce via intents.near current_salt), official NEAR 1Click SDK solver quotes, confidential intent splitting, a deterministic AI agent policy firewall, live WebCrypto Ed25519 signing, Z3 SMT 6 of 6 proofs, and a cross-language Python differential oracle.

Live Demo: https://dividendforensics.github.io/cloakintent-bnb/
GitHub Repo: https://github.com/dividendforensics/cloakintent-bnb

What You Will See in This Walkthrough:
00:00 CloakIntent BNB v2.0 Overview and Live NEAR Private Shard Auth HTTP 200
00:13 Live 1Click Quote, Exact 32B VersionedNonce Proof, and Multi-Hop Solver Flow Graph
00:29 Autonomous AI Agent Red-Team Firewall Blocking Four Attack Vectors
00:46 Live WebCrypto Ed25519 NEP-413 Envelope Verification and Forgery Detection
01:02 Z3 SMT 6 of 6 UNSAT Proofs and Python vs TypeScript Differential Oracle
```
