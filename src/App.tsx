import { useEffect, useMemo, useState } from "react";
import {
  INTENT_PRESETS,
  buildConfidentialIntentPlan,
  buildObserverComparison,
  buildPolicyFromPlan,
  evaluateAgentProposal,
  parseDecimalToUnits,
  signIntentEnvelope,
  verifyIntentEnvelope,
  type ConfidentialityMode,
  type EnvelopeVerificationResult,
  type PolicyEvaluationResult,
  type SignedEnvelopeBundle,
} from "./core/cloakEngine";
import {
  fetchLiveCrossChainTokens,
  fetchLiveDryQuote,
  type LiveQuoteResult,
  type LiveTokenCatalog,
} from "./core/nearOneClick";
import {
  authenticateConfidentialShardSession,
  type ConfidentialSessionProof,
} from "./core/nearConfidentialAuth";
import { pingBscTestnetRpc, signDigestWithMetaMask, type BscRpcStatus, type WalletSignResult } from "./core/bscWallet";
import { shortHex } from "./core/sha256";
import { IntentFlowViz } from "./components/IntentFlowViz";
import z3Report from "../verification/z3-proof-report.json";
import oracleReport from "../verification/differential-oracle-report.json";

type TabId = "router" | "redteam" | "envelope" | "proofs";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("router");
  const [presetId, setPresetId] = useState<string>(INTENT_PRESETS[0].id);
  const [chunkCount, setChunkCount] = useState<number>(INTENT_PRESETS[0].chunkCount);
  const [slippageBps, setSlippageBps] = useState<number>(INTENT_PRESETS[0].slippageBps);
  const [confidentiality, setConfidentiality] = useState<ConfidentialityMode>("public");
  const [authToken, setAuthToken] = useState<string>("");
  const [selectedChunk, setSelectedChunk] = useState<number>(0);

  const [catalog, setCatalog] = useState<LiveTokenCatalog | null>(null);
  const [quote, setQuote] = useState<LiveQuoteResult | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);
  const [rpcStatus, setRpcStatus] = useState<BscRpcStatus | null>(null);
  const [rpcLoading, setRpcLoading] = useState<boolean>(false);
  const [shardProof, setShardProof] = useState<ConfidentialSessionProof | null>(null);
  const [shardLoading, setShardLoading] = useState<boolean>(false);

  const [policyLog, setPolicyLog] = useState<PolicyEvaluationResult[]>([]);
  const [signedBundle, setSignedBundle] = useState<SignedEnvelopeBundle | null>(null);
  const [verifyResult, setVerifyResult] = useState<EnvelopeVerificationResult | null>(null);
  const [tampered, setTampered] = useState<boolean>(false);
  const [walletSign, setWalletSign] = useState<WalletSignResult | null>(null);

  const activePreset = useMemo(
    () => INTENT_PRESETS.find((p) => p.id === presetId) ?? INTENT_PRESETS[0],
    [presetId]
  );

  const plan = useMemo(
    () =>
      buildConfidentialIntentPlan({
        presetId: activePreset.id,
        title: activePreset.label,
        originBlockchain: activePreset.originBlockchain,
        originSymbol: activePreset.originSymbol,
        originDecimals: activePreset.originDecimals,
        originAssetId: activePreset.originAssetId,
        destSymbol: activePreset.destSymbol,
        destDecimals: activePreset.destDecimals,
        destAssetId: activePreset.destAssetId,
        totalAmountMicro: BigInt(activePreset.totalAmountMicro),
        chunkCount,
        slippageBps,
        minSpreadSec: activePreset.minSpreadSec,
        recipientAddress: activePreset.recipientAddress,
        refundAddress: activePreset.refundAddress,
        confidentiality,
        deterministicNonce: `${activePreset.deterministicNonce}-c${chunkCount}-s${slippageBps}`,
      }),
    [activePreset, chunkCount, slippageBps, confidentiality]
  );

  const policy = useMemo(() => {
    const p = buildPolicyFromPlan(
      plan,
      parseDecimalToUnits(activePreset.policyMaxBudgetFormatted, activePreset.originDecimals),
      activePreset.policyMaxSlippageBps
    );
    p.spentNonces = [plan.chunks[0].nonce];
    return p;
  }, [plan, activePreset]);

  const observer = useMemo(() => buildObserverComparison(plan), [plan]);

  const liveSpotEstimate = useMemo(() => {
    if (!catalog) return null;
    const allTokens = [...catalog.originTokens, ...catalog.bscTokens];
    const originToken =
      allTokens.find((t) => t.assetId === activePreset.originAssetId) ??
      allTokens.find(
        (t) =>
          String(t.symbol).toUpperCase() === activePreset.originSymbol.toUpperCase() &&
          String(t.blockchain).toLowerCase() === activePreset.originBlockchain.toLowerCase()
      );
    const destToken =
      allTokens.find((t) => t.assetId === activePreset.destAssetId) ??
      allTokens.find(
        (t) =>
          String(t.symbol).toUpperCase() === activePreset.destSymbol.toUpperCase() &&
          String(t.blockchain).toLowerCase() === "bsc"
      );
    if (!originToken?.price || !destToken?.price || destToken.price <= 0) return null;
    const chunk0In =
      Number(plan.chunks[0].amountMicro) / 10 ** activePreset.originDecimals;
    const usdValue = chunk0In * originToken.price;
    const outAmount = usdValue / destToken.price;
    return {
      outAmount,
      usdValue,
      formatted: `${outAmount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: activePreset.destSymbol === "BNB" ? 4 : 2,
      })} ${plan.destSymbol}`,
      isLive: catalog.source === "LIVE_1CLICK_API",
    };
  }, [catalog, activePreset, plan.chunks, plan.destSymbol]);

  useEffect(() => {
    let alive = true;
    fetchLiveCrossChainTokens().then((res) => {
      if (alive) setCatalog(res);
    });
    setShardLoading(true);
    authenticateConfidentialShardSession().then((res) => {
      if (!alive) return;
      setShardProof(res);
      setShardLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setTampered(false);
    signIntentEnvelope(plan).then(async (bundle) => {
      if (!alive) return;
      setSignedBundle(bundle);
      const res = await verifyIntentEnvelope(bundle, bundle.envelopeSnapshot);
      if (alive) setVerifyResult(res);
    });
    return () => {
      alive = false;
    };
  }, [plan]);

  async function handleFetchQuote() {
    setQuoteLoading(true);
    const res = await fetchLiveDryQuote({
      originAssetId: activePreset.originAssetId,
      destAssetId: activePreset.destAssetId,
      amountMicro: plan.chunks[0].amountMicro,
      slippageBps,
      refundTo: activePreset.refundAddress,
      recipient: activePreset.recipientAddress,
      confidentiality,
      authToken: authToken || undefined,
    });
    setQuote(res);
    setQuoteLoading(false);
  }

  async function handlePingRpc() {
    setRpcLoading(true);
    setRpcStatus(await pingBscTestnetRpc());
    setRpcLoading(false);
  }

  async function handleReauthShard() {
    setShardLoading(true);
    setShardProof(await authenticateConfidentialShardSession());
    setShardLoading(false);
  }

  function selectPreset(id: string) {
    const p = INTENT_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(p.id);
    setChunkCount(p.chunkCount);
    setSlippageBps(p.slippageBps);
    setSelectedChunk(0);
    setPolicyLog([]);
    setWalletSign(null);
    setQuote(null);
  }

  function runAttack(kind: "valid" | "budget" | "slippage" | "replay" | "recipient") {
    let proposal;
    if (kind === "valid") {
      proposal = {
        id: `PROP-${Date.now().toString(36)}`,
        label: "Compliant Treasury Split",
        description: "Within budget, slippage, allowlist, timing spread, and fresh nonce.",
        amountMicro: plan.totalAmountMicro,
        slippageBps,
        destSymbol: plan.destSymbol,
        recipientAddress: plan.recipientAddress,
        chunkCount: plan.chunks.length,
        deadlineSpreadSec: plan.totalSpreadSec,
        nonce: `fresh-${Date.now()}`,
      };
    } else if (kind === "budget") {
      proposal = {
        id: `ATK-BUDGET`,
        label: "Prompt-Injection Treasury Drain",
        description: "Hidden instruction attempts to drain +50,000 USDC over hard cap.",
        amountMicro: (BigInt(policy.maxBudgetMicro) + parseDecimalToUnits("50000", activePreset.originDecimals)).toString(),
        slippageBps,
        destSymbol: plan.destSymbol,
        recipientAddress: plan.recipientAddress,
        chunkCount: plan.chunks.length,
        deadlineSpreadSec: plan.totalSpreadSec,
        nonce: `fresh-budget-${Date.now()}`,
      };
    } else if (kind === "slippage") {
      proposal = {
        id: `ATK-MEV`,
        label: "MEV Sandwich Slippage Attack",
        description: "Compromised agent widens slippage tolerance to 8.50% (850 bps).",
        amountMicro: plan.chunks[0].amountMicro,
        slippageBps: 850,
        destSymbol: plan.destSymbol,
        recipientAddress: plan.recipientAddress,
        chunkCount: plan.chunks.length,
        deadlineSpreadSec: plan.totalSpreadSec,
        nonce: `fresh-mev-${Date.now()}`,
      };
    } else if (kind === "replay") {
      proposal = {
        id: `ATK-REPLAY`,
        label: "Intent Replay Nonce Attack",
        description: "Re-submits already consumed chunk #1 nonce.",
        amountMicro: plan.chunks[0].amountMicro,
        slippageBps,
        destSymbol: plan.destSymbol,
        recipientAddress: plan.recipientAddress,
        chunkCount: plan.chunks.length,
        deadlineSpreadSec: plan.totalSpreadSec,
        nonce: plan.chunks[0].nonce,
      };
    } else {
      proposal = {
        id: `ATK-ADDR`,
        label: "Unauthorized Attacker Recipient",
        description: "Redirects BSC settlement to non-allowlisted address.",
        amountMicro: plan.chunks[0].amountMicro,
        slippageBps,
        destSymbol: plan.destSymbol,
        recipientAddress: "0x000000000000000000000000000000000000dead",
        chunkCount: plan.chunks.length,
        deadlineSpreadSec: plan.totalSpreadSec,
        nonce: `fresh-addr-${Date.now()}`,
      };
    }
    const res = evaluateAgentProposal(proposal, policy);
    setPolicyLog((prev) => [res, ...prev].slice(0, 6));
  }

  async function handleInjectForgery() {
    if (!signedBundle) return;
    setTampered(true);
    const forged = JSON.parse(JSON.stringify(signedBundle.envelopeSnapshot)) as Record<string, unknown>;
    forged.totalAmountMicro = (BigInt(String(forged.totalAmountMicro)) + 1_000_000n).toString();
    setVerifyResult(await verifyIntentEnvelope(signedBundle, forged));
  }

  async function handleRestoreEnvelope() {
    if (!signedBundle) return;
    setTampered(false);
    setVerifyResult(await verifyIntentEnvelope(signedBundle, signedBundle.envelopeSnapshot));
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img src="./cloak-logo.png" alt="CloakIntent BNB" className="brand-logo" />
          <div>
            <div className="brand-title">CloakIntent BNB v2.0</div>
            <div className="brand-sub">
              Live NEAR Private Shard Auth · Official 1Click SDK · Ed25519 Policy Firewall
            </div>
          </div>
        </div>
        <div className="status-pills">
          <span className={`badge ${shardProof?.ok ? "badge-emerald" : "badge-gold"}`}>
            {shardProof?.ok
              ? `PRIVATE SHARD AUTH HTTP ${shardProof.privateShardHttpStatus}`
              : shardLoading
              ? "AUTHING SHARD..."
              : "SHARD AUTH READY"}
          </span>
          <span className={`badge ${catalog?.source === "LIVE_1CLICK_API" ? "badge-emerald" : "badge-gold"}`}>
            {catalog
              ? catalog.source === "LIVE_1CLICK_API"
                ? `${catalog.totalTokens} LIVE TOKENS · ${catalog.bscTokens.length} BSC`
                : "OFFLINE SNAPSHOT"
              : "LOADING 1CLICK..."}
          </span>
          <span className="badge badge-cyan">{z3Report.status}</span>
          <span className="badge badge-gold">TS ≡ Python Oracle</span>
          <button type="button" className="ghost-btn" onClick={handlePingRpc} disabled={rpcLoading}>
            {rpcLoading
              ? "Pinging BSC 97..."
              : rpcStatus?.ok
              ? `BSC 97 #${rpcStatus.blockNumber}`
              : "Ping Live BSC 97"}
          </button>
        </div>
      </header>

      <section className="hero">
        <img src="./cloak-hero.png" alt="" className="hero-bg" />
        <div className="hero-overlay">
          <span className="hero-kicker">BNB CHAIN PRIVACY HACKATHON · NEAR INTENTS TRACK ($10,000)</span>
          <h1>Confidential Cross-Chain Intents &amp; AI Agent Policy Firewall</h1>
          <p>
            Splits autonomous treasury swaps into unlinked, jittered solver intents settling on BNB
            Chain via the live <code>@defuse-protocol/one-click-sdk-typescript@0.1.26</code> API —
            protected by deterministic prompt-injection guardrails, live WebCrypto Ed25519
            NEP-413 signatures, Z3 6/6 formal proofs, and a Python differential oracle.
          </p>
        </div>
      </section>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Live NEAR 1Click Valuation (Chunk #1)</div>
          <div className="kpi-value" style={{ color: "var(--emerald)" }}>
            {quoteLoading
              ? "QUOTING..."
              : quote?.ok
              ? `${Number(quote.amountOutFormatted).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: activePreset.destSymbol === "BNB" ? 4 : 2,
                })} ${plan.destSymbol}`
              : quote?.source === "AUTH_REQUIRED"
              ? "AUTH REQUIRED"
              : liveSpotEstimate
              ? liveSpotEstimate.formatted
              : "READY"}
          </div>
          <div className="kpi-sub">
            {quote?.ok
              ? `HTTP ${quote.httpStatus} · ETA ${quote.timeEstimateSec}s · ${quote.latencyMs} ms`
              : liveSpotEstimate
              ? liveSpotEstimate.isLive
                ? "Live 1Click Spot · Click for solver quote"
                : "Spot Estimate · Click for solver quote"
              : "1click.chaindefuser.com/v0/tokens"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Exact Split Conservation</div>
          <div className="kpi-value" style={{ color: "var(--gold)" }}>
            {plan.conservationExact ? "0 DUST LEAK" : "MISMATCH"}
          </div>
          <div className="kpi-sub">
            {plan.chunks.length} chunks · {plan.totalAmountFormatted}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Temporal Decorrelation</div>
          <div className="kpi-value" style={{ color: "var(--cyan)" }}>
            {plan.totalSpreadSec}s Spread
          </div>
          <div className="kpi-sub">
            min gap {plan.actualMinGapSec}s (&ge; {plan.minSpreadSec}s floor)
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Cryptographic Envelope</div>
          <div className="kpi-value" style={{ color: verifyResult?.valid ? "var(--emerald)" : "var(--crimson)" }}>
            {verifyResult ? verifyResult.statusLabel : "SIGNING..."}
          </div>
          <div className="kpi-sub">
            {signedBundle ? `${signedBundle.algorithm} · NEP-413/EIP-191` : "WebCrypto live"}
          </div>
        </div>
      </section>

      <nav className="tabs" role="tablist">
        <button type="button" className={`tab-btn ${activeTab === "router" ? "active" : ""}`} onClick={() => setActiveTab("router")}>
          1. Live 1Click &amp; Flow Graph
        </button>
        <button type="button" className={`tab-btn ${activeTab === "redteam" ? "active" : ""}`} onClick={() => setActiveTab("redteam")}>
          2. Agent Red-Team Firewall
        </button>
        <button type="button" className={`tab-btn ${activeTab === "envelope" ? "active" : ""}`} onClick={() => setActiveTab("envelope")}>
          3. Ed25519 Intent Envelope
        </button>
        <button type="button" className={`tab-btn ${activeTab === "proofs" ? "active" : ""}`} onClick={() => setActiveTab("proofs")}>
          4. Z3 6/6 &amp; Python Oracle
        </button>
      </nav>

      {activeTab === "router" && (
        <>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Configure Confidential Cross-Chain Route to BNB Chain</h2>
                <p className="panel-subtitle">
                  Streams live token spot prices from <code>/v0/tokens</code> and executes on-demand
                  solver quotes via <code>POST /v0/quote</code> when clicked (zero wallet required).
                  Switch to <code>basic</code> or <code>advanced</code> with an optional Partner
                  JWT for confidential quotes.
                </p>
              </div>
              <button type="button" className="primary-btn" onClick={handleFetchQuote} disabled={quoteLoading}>
                {quoteLoading ? "Fetching Live Quote..." : "Fetch Live 1Click Quote"}
              </button>
            </div>

            <div className="btn-row" style={{ marginBottom: 12 }}>
              {INTENT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`ghost-btn ${presetId === p.id ? "active" : ""}`}
                  onClick={() => selectPreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="btn-row" style={{ marginBottom: 10 }}>
              <label className="kv-key">
                Chunks:{" "}
                <select
                  className="select mono"
                  value={chunkCount}
                  onChange={(e) => {
                    setChunkCount(Number(e.target.value));
                    setSelectedChunk(0);
                  }}
                >
                  {[3, 4, 5, 6].map((k) => (
                    <option key={k} value={k}>
                      {k} splits
                    </option>
                  ))}
                </select>
              </label>
              <label className="kv-key">
                Slippage Cap:{" "}
                <select
                  className="select mono"
                  value={slippageBps}
                  onChange={(e) => setSlippageBps(Number(e.target.value))}
                >
                  {[50, 75, 100].map((b) => (
                    <option key={b} value={b}>
                      {b} bps ({(b / 100).toFixed(2)}%)
                    </option>
                  ))}
                </select>
              </label>
              <label className="kv-key">
                1Click Confidentiality:{" "}
                <select
                  className="select mono"
                  value={confidentiality}
                  onChange={(e) => setConfidentiality(e.target.value as ConfidentialityMode)}
                >
                  <option value="public">public (live dry quote)</option>
                  <option value="basic">basic (requires auth)</option>
                  <option value="advanced">advanced (requires auth)</option>
                </select>
              </label>
              {confidentiality !== "public" && (
                <input
                  className="input mono"
                  style={{ minWidth: 220 }}
                  type="password"
                  placeholder="Optional Bearer Auth Token"
                  value={authToken}
                  onChange={(e) => setAuthToken(e.target.value)}
                />
              )}
            </div>

            {quote && (
              <div className={`banner ${quote.ok ? "ok" : quote.source === "AUTH_REQUIRED" ? "warn" : "err"}`}>
                <strong>{quote.ok ? "LIVE 1CLICK SOLVER QUOTE:" : "1CLICK STATUS:"}</strong>{" "}
                {quote.message}
                {quote.ok && (
                  <div className="mono" style={{ marginTop: 6, fontSize: "0.74rem" }}>
                    in: {quote.amountInFormatted} {plan.originSymbol} (${quote.amountInUsd}) → out:{" "}
                    {quote.amountOutFormatted} {plan.destSymbol} (${quote.amountOutUsd}) ·
                    minAmountOut: {quote.minAmountOut}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="panel" style={{ borderColor: shardProof?.ok ? "rgba(16,185,129,0.45)" : undefined }}>
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  Live NEAR Confidential Private Shard Session (ERC-191 + 32B VersionedNonce)
                </h2>
                <p className="panel-subtitle">
                  Queries live <code>intents.near::current_salt</code>, builds the exact 32-byte{" "}
                  <code>VersionedNonce</code>, signs an empty ownership intent via ERC-191,
                  exchanges it at <code>POST /v0/auth/authenticate</code>, and verifies live{" "}
                  <code>GET /v0/account/balances</code> on the NEAR Confidential Private Shard
                  (raw JWT discarded immediately in memory — zero secrets stored or displayed).
                </p>
              </div>
              <div className="btn-row">
                <span className={`badge ${shardProof?.ok ? "badge-emerald" : "badge-gold"}`}>
                  {shardProof?.ok
                    ? `PRIVATE SHARD AUTH HTTP ${shardProof.privateShardHttpStatus}`
                    : shardLoading
                    ? "VERIFYING..."
                    : "IDLE"}
                </span>
                <button type="button" className="ghost-btn" onClick={handleReauthShard} disabled={shardLoading}>
                  {shardLoading ? "Authenticating..." : "Re-Auth Private Shard"}
                </button>
              </div>
            </div>
            {shardProof ? (
              <div className="split-2">
                <div className="subcard emerald">
                  <div className="kv-row">
                    <span className="kv-key">intents.near::current_salt</span>
                    <span className="kv-val" style={{ color: "var(--gold)" }}>
                      0x{shardProof.saltHex} ({shardProof.saltLive ? "LIVE RPC" : "FALLBACK"})
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="kv-key">32B VersionedNonce Prefix</span>
                    <span className="kv-val" style={{ color: "var(--cyan)" }}>
                      {shardProof.nonceHexPrefix}... ({shardProof.nonceBytes} bytes)
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="kv-key">Ephemeral ERC-191 Signer</span>
                    <span className="kv-val">{shortHex(shardProof.signerAddress, 10, 6)}</span>
                  </div>
                </div>
                <div className="subcard cyan">
                  <div className="kv-row">
                    <span className="kv-key">POST /v0/auth/authenticate</span>
                    <span className="kv-val" style={{ color: "var(--emerald)" }}>
                      HTTP {shardProof.authHttpStatus} · JWT {shardProof.expiresInSec}s ({shardProof.jwtLengthBytes}B)
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="kv-key">GET /v0/account/balances</span>
                    <span className="kv-val" style={{ color: "var(--emerald)" }}>
                      HTTP {shardProof.privateShardHttpStatus} · {shardProof.balancesCount} private balances
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="kv-key">End-to-End Auth Latency</span>
                    <span className="kv-val">{shardProof.latencyMs} ms</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="banner warn">Authenticating live session with NEAR Confidential Private Shard...</div>
            )}
            <div className="banner ok" style={{ marginTop: 10 }}>
              <strong>Why CloakIntent Splits Exist (Official NEAR Docs Warning):</strong> Foreign-to-foreign
              Confidential Intents hide swap execution on the private shard, yet public chain deposits &amp;
              withdrawals of matching size/timing can still be linked. CloakIntent breaks that correlation
              with non-uniform BigInt splits + jittered solver deadlines (&ge; {plan.minSpreadSec}s gap).
            </div>
          </section>

          <section className="split-2">
            <div className="subcard cyan">
              <div className="subcard-head">
                <strong>Public Chain Observer Sees</strong>
                <span className="badge badge-slate">Zero Linkage</span>
              </div>
              {observer.publicView.visibleItems.map((row) => (
                <div key={row.label} className="kv-row">
                  <span className="kv-key">{row.label}</span>
                  <span className="kv-val">{row.value}</span>
                </div>
              ))}
              <div className="kv-row">
                <span className="kv-key">Leaked Treasury Total</span>
                <span className="kv-val" style={{ color: "var(--emerald)" }}>
                  {observer.publicView.leakedAmounts}
                </span>
              </div>
            </div>

            <div className="subcard gold">
              <div className="subcard-head">
                <strong>Private Agent Plan (Local Only)</strong>
                <span className="badge badge-gold">Never Broadcast</span>
              </div>
              {observer.privateView.protectedItems.map((row) => (
                <div key={row.label} className="kv-row">
                  <span className="kv-key">{row.label}</span>
                  <span className="kv-val">{row.value}</span>
                </div>
              ))}
            </div>
          </section>

          <IntentFlowViz
            plan={plan}
            selectedIndex={selectedChunk}
            onSelectChunk={setSelectedChunk}
          />
        </>
      )}

      {activeTab === "redteam" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Autonomous AI Agent Policy Firewall (Red-Team Lab)</h2>
              <p className="panel-subtitle">
                Simulates compromised or prompt-injected AI agent swap proposals against hard
                deterministic treasury guardrails before any intent can be signed or submitted.
              </p>
            </div>
            <span className="badge badge-emerald">DETERMINISTIC ENFORCEMENT</span>
          </div>

          <div className="split-2">
            <div className="subcard gold">
              <div className="subcard-head">
                <strong>Active Treasury Guardrail Policy</strong>
                <span className="badge badge-slate">{plan.planId}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Max Budget Cap</span>
                <span className="kv-val">
                  {activePreset.policyMaxBudgetFormatted} {plan.originSymbol}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Max Slippage Ceiling</span>
                <span className="kv-val">{policy.maxSlippageBps} bps</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Allowed Destination</span>
                <span className="kv-val">{policy.allowedDestSymbols.join(", ")}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Allowlisted Recipient</span>
                <span className="kv-val">{shortHex(plan.recipientAddress, 10, 6)}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Spent Nonces Tracked</span>
                <span className="kv-val">{policy.spentNonces.length} active</span>
              </div>

              <div className="btn-row" style={{ marginTop: 14 }}>
                <button type="button" className="primary-btn" onClick={() => runAttack("valid")}>
                  Test Compliant Proposal
                </button>
                <button type="button" className="danger-btn" onClick={() => runAttack("budget")}>
                  Attack: Budget Drain (+50k)
                </button>
                <button type="button" className="danger-btn" onClick={() => runAttack("slippage")}>
                  Attack: MEV Slippage (850 bps)
                </button>
                <button type="button" className="danger-btn" onClick={() => runAttack("replay")}>
                  Attack: Replay Spent Nonce
                </button>
                <button type="button" className="danger-btn" onClick={() => runAttack("recipient")}>
                  Attack: Unauthorized Recipient
                </button>
              </div>
            </div>

            <div className="subcard">
              <div className="subcard-head">
                <strong>Live Firewall Audit Trace</strong>
                <span className="badge badge-cyan">{policyLog.length} events</span>
              </div>
              {policyLog.length === 0 ? (
                <div className="banner warn">
                  Trigger a compliant proposal or any attack vector on the left to inspect
                  deterministic policy enforcement.
                </div>
              ) : (
                policyLog.map((entry, idx) => (
                  <div
                    key={`${entry.proposalId}-${idx}`}
                    className={`banner ${entry.approved ? "ok" : "err"}`}
                  >
                    <strong>{entry.proposalLabel}:</strong> {entry.summary}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {activeTab === "envelope" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">NEP-413 / EIP-191 Cryptographic Intent Envelope</h2>
              <p className="panel-subtitle">
                Signs the canonical intent bundle live in your browser with WebCrypto Ed25519
                (zero wallet needed) and detects even a +1 micro-unit forgery instantly.
              </p>
            </div>
            <span className={`badge ${verifyResult?.valid ? "badge-emerald" : "badge-crimson"}`}>
              {verifyResult ? verifyResult.statusLabel : "SIGNING"}
            </span>
          </div>

          <div className="btn-row" style={{ marginBottom: 12 }}>
            <button type="button" className="danger-btn" onClick={handleInjectForgery} disabled={tampered}>
              Inject +1 USDT Forgery
            </button>
            <button type="button" className="ghost-btn" onClick={handleRestoreEnvelope}>
              Restore Authentic Envelope
            </button>
            <button
              type="button"
              className="primary-btn"
              onClick={async () => setWalletSign(await signDigestWithMetaMask(plan.intentDigest))}
            >
              Sign Digest with MetaMask (EIP-191)
            </button>
          </div>

          {walletSign && (
            <div className={`banner ${walletSign.ok ? "ok" : "warn"}`} style={{ marginBottom: 12 }}>
              {walletSign.message}
            </div>
          )}

          <div className="split-2">
            <div className={`subcard ${verifyResult?.valid ? "emerald" : "crimson"}`}>
              <div className="subcard-head">
                <strong>Live Signature &amp; Digest Checks</strong>
                <span className="badge badge-gold">{signedBundle?.algorithm ?? "Ed25519"}</span>
              </div>
              {verifyResult?.details.map((d) => (
                <div key={d} className={`banner ${verifyResult.valid ? "ok" : "err"}`}>
                  {d}
                </div>
              ))}
              {signedBundle && (
                <>
                  <div className="kv-row" style={{ marginTop: 10 }}>
                    <span className="kv-key">Public Key</span>
                    <span className="kv-val">{shortHex(signedBundle.publicKeyHex, 12, 8)}</span>
                  </div>
                  <div className="kv-row">
                    <span className="kv-key">Signature</span>
                    <span className="kv-val" style={{ color: "var(--gold)" }}>
                      {shortHex(signedBundle.signatureHex, 12, 8)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="subcard">
              <div className="subcard-head">
                <strong>Canonical Intent Envelope JSON</strong>
                <span className="badge badge-slate">{plan.planId}</span>
              </div>
              <div className="mono-block">
                {JSON.stringify(
                  tampered && signedBundle
                    ? {
                        ...signedBundle.envelopeSnapshot,
                        totalAmountMicro: (
                          BigInt(String(signedBundle.envelopeSnapshot.totalAmountMicro)) + 1_000_000n
                        ).toString(),
                      }
                    : signedBundle?.envelopeSnapshot ?? plan.envelopePayload,
                  null,
                  2
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === "proofs" && (
        <>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Z3 SMT Formal Verification Proofs ({z3Report.status})</h2>
                <p className="panel-subtitle">
                  Machine-verified invariants proving conservation, slippage floors, budget caps,
                  replay safety, timing spread, and sibling chunk non-identifiability.
                </p>
              </div>
              <span className="badge badge-emerald">{z3Report.status}</span>
            </div>
            <div className="proof-grid">
              {z3Report.theorems.map((t) => (
                <div key={t.id} className="subcard emerald">
                  <div className="subcard-head">
                    <span className="badge badge-emerald">{t.id}</span>
                    <span className="badge badge-slate">{t.status}</span>
                  </div>
                  <strong>{t.title}</strong>
                  <div className="formula-box">{t.formula}</div>
                  <div className="panel-subtitle">{t.description}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Cross-Language Differential Oracle (TS ≡ Python)</h2>
                <p className="panel-subtitle">
                  An independent Python script (zero shared code) re-derives every chunk weight,
                  jittered deadline, replay nonce, stealth commitment, slippage floor, and the
                  canonical NEP-413 digest — rejecting a forged <code>+1 bps</code> tamper.
                </p>
              </div>
              <span className="badge badge-gold">{oracleReport.oracle_status}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Plan ID &amp; Conservation</span>
              <span className="kv-val">
                {oracleReport.plan_id} · {oracleReport.chunk_count} chunks ·{" "}
                {oracleReport.total_amount_micro} micro
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Canonical Intent Digest (TS === Python)</span>
              <span className="kv-val" style={{ color: "var(--cyan)" }}>
                0x{oracleReport.intent_digest}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Forged +1 bps Slippage Tamper</span>
              <span className="kv-val" style={{ color: "var(--emerald)" }}>
                {oracleReport.forged_plus_1bps_rejected ? "REJECTED" : "FAILED"} (0x
                {oracleReport.forged_digest_preview}...)
              </span>
            </div>
          </section>
        </>
      )}

      <footer className="footer">
        <div>
          CloakIntent BNB v2.0 · Live NEAR Confidential Private Shard Auth (ERC-191 + 32B
          VersionedNonce) · Official @defuse-protocol/one-click-sdk-typescript@0.1.26 · WebCrypto
          Ed25519 · Z3 6/6 UNSAT · TS ≡ Python Oracle.
        </div>
        <div>BNB Chain Privacy Hackathon · NEAR Intents Track</div>
      </footer>
    </div>
  );
}
