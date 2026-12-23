# Muse Submission Pack — CloakIntent BNB (BNB Chain Privacy Hackathon · NEAR Intents Track)

> **Zero Secrets Verified:** No API keys, tokens, `.env`, or personal data included.
> **YouTube Angle Brackets Verified:** `YT_ANGLE_BRACKETS=0` (zero angle brackets in title or description).

---

## 13-Field Muse Submission Sheet

1. **대회명 (Hackathon):** BNB Chain Privacy Hackathon (HackQuest · $65,000 Prize Pool · Deadline 2027-01-16 08:59 KST / 2027-01-15 23:59 UTC)
2. **프로젝트명 (Project Name):** CloakIntent BNB
3. **태그라인 (Tagline, 1 line EN):** Confidential cross-chain solver intents on BNB Chain powered by the official NEAR 1Click SDK, WebCrypto Ed25519 envelopes, an AI agent policy firewall, and Z3 6/6 formal proofs.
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
    - **What it does:** CloakIntent BNB connects directly to the live NEAR 1Click solver network (`@defuse-protocol/one-click-sdk-typescript@0.1.26`), splits treasury intents into non-uniform, temporally jittered chunks with unique replay-protection nonces and stealth commitments, enforces deterministic pre-signing agent guardrails, signs canonical NEP-413 / EIP-191 envelopes live with browser WebCrypto Ed25519, and proves all core invariants formally with Z3 and an independent Python differential oracle.
    - **How we built it:**
      - Live `@defuse-protocol/one-click-sdk-typescript@0.1.26` integration (`src/core/nearOneClick.ts`) fetching real-time tokens (235+ live cross-chain assets, 16 on BSC) and live dry-run quotes from `https://1click.chaindefuser.com/v0/quote`, with transparent pass-through for authenticated `basic` / `advanced` Confidential Intent modes.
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
    - Live token discovery and public `dry: true` solver quotes call `https://1click.chaindefuser.com` live with zero mocks.
    - Authenticated `basic` / `advanced` Confidential Intent quotes transparently return HTTP 401 guidance unless the user supplies a bearer token.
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
`CloakIntent BNB - Confidential NEAR 1Click Intents and AI Agent Policy Firewall on BNB Chain`

**Description:**
```
CloakIntent BNB is built fresh for the BNB Chain Privacy Hackathon on HackQuest (NEAR Intents Track), combining the official NEAR 1Click SDK with confidential intent splitting, a deterministic AI agent policy firewall, live WebCrypto Ed25519 signing, Z3 SMT formal proofs, and a cross-language Python differential oracle.

Live Demo: https://dividendforensics.github.io/cloakintent-bnb/
GitHub Repo: https://github.com/dividendforensics/cloakintent-bnb

What You Will See in This Walkthrough:
00:00 CloakIntent BNB Overview and Live NEAR 1Click Token Discovery
00:13 Interactive Multi-Hop Confidential Solver Flow and Live Quote to BNB Chain
00:29 Autonomous AI Agent Red-Team Firewall Blocking Four Attack Vectors
00:46 Live WebCrypto Ed25519 NEP-413 Envelope Verification and Forgery Detection
01:02 Z3 SMT 6 of 6 UNSAT Proofs and Python vs TypeScript Differential Oracle
```
