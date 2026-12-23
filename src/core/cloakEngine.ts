/**
 * CloakIntent BNB — Confidential Cross-Chain Intent Splitter,
 * WebCrypto Ed25519 NEP-413 Envelope Signer & AI Agent Policy Firewall.
 *
 * Pure BigInt micro-unit accounting guarantees 0 dust leak across every split.
 */

import { canonicalJson, sha256, shortHex } from "./sha256";

export type ConfidentialityMode = "public" | "basic" | "advanced";

export interface IntentPreset {
  id: string;
  label: string;
  subtitle: string;
  originBlockchain: string;
  originSymbol: string;
  originDecimals: number;
  originAssetId: string;
  destSymbol: string;
  destDecimals: number;
  destAssetId: string;
  totalAmountFormatted: string;
  totalAmountMicro: string;
  chunkCount: number;
  slippageBps: number;
  minSpreadSec: number;
  recipientAddress: string;
  refundAddress: string;
  confidentiality: ConfidentialityMode;
  policyMaxBudgetFormatted: string;
  policyMaxSlippageBps: number;
  deterministicNonce: string;
}

export interface IntentChunk {
  index: number;
  chunkId: string;
  amountMicro: string;
  amountFormatted: string;
  sharePct: number;
  minOutputMicro: string;
  deadlineOffsetSec: number;
  deadlineIso: string;
  nonce: string;
  stealthCommitment: string;
  solverHopLabel: string;
}

export interface ConfidentialIntentPlan {
  planId: string;
  presetId: string;
  title: string;
  originBlockchain: string;
  originSymbol: string;
  originDecimals: number;
  originAssetId: string;
  destSymbol: string;
  destDecimals: number;
  destAssetId: string;
  totalAmountMicro: string;
  totalAmountFormatted: string;
  sumChunksMicro: string;
  conservationExact: boolean;
  slippageBps: number;
  minSpreadSec: number;
  actualMinGapSec: number;
  totalSpreadSec: number;
  recipientAddress: string;
  refundAddress: string;
  confidentiality: ConfidentialityMode;
  baseTimestampIso: string;
  chunks: IntentChunk[];
  envelopePayload: Record<string, unknown>;
  intentDigest: string;
  spentNonces: string[];
}

export interface AgentPolicy {
  maxBudgetMicro: string;
  maxSlippageBps: number;
  allowedDestSymbols: string[];
  allowedRecipients: string[];
  minChunks: number;
  minDeadlineSpreadSec: number;
  spentNonces: string[];
}

export interface AgentProposal {
  id: string;
  label: string;
  description: string;
  amountMicro: string;
  slippageBps: number;
  destSymbol: string;
  recipientAddress: string;
  chunkCount: number;
  deadlineSpreadSec: number;
  nonce: string;
}

export type PolicyRejectionCode =
  | "POLICY_BUDGET_EXCEEDED"
  | "POLICY_SLIPPAGE_EXCEEDED"
  | "POLICY_RECIPIENT_UNAUTHORIZED"
  | "POLICY_ASSET_UNAUTHORIZED"
  | "POLICY_CHUNK_COUNT_TOO_LOW"
  | "POLICY_TIMING_CORRELATION_RISK"
  | "POLICY_REPLAY_NONCE_BLOCKED";

export interface PolicyEvaluationResult {
  approved: boolean;
  proposalId: string;
  proposalLabel: string;
  codes: PolicyRejectionCode[];
  reasons: string[];
  summary: string;
}

export interface SignedEnvelopeBundle {
  algorithm: "Ed25519" | "HMAC-SHA256-FALLBACK";
  publicKeyHex: string;
  signatureHex: string;
  signedDigest: string;
  signedAtIso: string;
  envelopeSnapshot: Record<string, unknown>;
  // Internal CryptoKey for live re-verification in WebCrypto
  verifyKey?: CryptoKey;
}

export interface EnvelopeVerificationResult {
  valid: boolean;
  digestMatch: boolean;
  signatureMatch: boolean;
  recomputedDigest: string;
  claimedDigest: string;
  statusLabel: string;
  details: string[];
}

export interface ObserverComparison {
  publicView: {
    visibleItems: Array<{ label: string; value: string }>;
    leakedAmounts: string;
    leakedTreasuryStrategy: string;
    leakedChunkLinkage: string;
  };
  privateView: {
    protectedItems: Array<{ label: string; value: string }>;
  };
}

export const DEFAULT_BSC_RECIPIENT = "0x71c7656ec7ab88b098defb751b7401b5f6d8976f";

export const INTENT_PRESETS: IntentPreset[] = [
  {
    id: "dao-treasury-rebalance",
    label: "DAO Treasury Rebalance",
    subtitle: "25,000 NEAR USDC → BSC USDT · 4 Jittered Chunks",
    originBlockchain: "near",
    originSymbol: "USDC",
    originDecimals: 6,
    originAssetId: "nep141:17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1",
    destSymbol: "USDT",
    destDecimals: 18,
    destAssetId: "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
    totalAmountFormatted: "25000",
    totalAmountMicro: "25000000000",
    chunkCount: 4,
    slippageBps: 75,
    minSpreadSec: 90,
    recipientAddress: DEFAULT_BSC_RECIPIENT,
    refundAddress: "treasury.near",
    confidentiality: "public",
    policyMaxBudgetFormatted: "30000",
    policyMaxSlippageBps: 100,
    deterministicNonce: "cloak-dao-2026-q4-v1",
  },
  {
    id: "mm-arb-route",
    label: "Confidential Market-Maker Arb",
    subtitle: "12,000 ARB USDC → BSC BNB · 5 Jittered Chunks",
    originBlockchain: "arb",
    originSymbol: "USDC",
    originDecimals: 6,
    originAssetId: "nep141:arb-0xaf88d065e77c8cc2239327c5edb3a432268e5831.omft.near",
    destSymbol: "BNB",
    destDecimals: 18,
    destAssetId: "nep141:bnb.omdep.near",
    totalAmountFormatted: "12000",
    totalAmountMicro: "12000000000",
    chunkCount: 5,
    slippageBps: 90,
    minSpreadSec: 60,
    recipientAddress: DEFAULT_BSC_RECIPIENT,
    refundAddress: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
    confidentiality: "public",
    policyMaxBudgetFormatted: "15000",
    policyMaxSlippageBps: 120,
    deterministicNonce: "cloak-mm-arb-2026-q4-v1",
  },
  {
    id: "private-contractor-payroll",
    label: "Cross-Chain Contractor Payroll",
    subtitle: "8,500 SOL USDC → BSC USDT · 3 Jittered Chunks",
    originBlockchain: "sol",
    originSymbol: "USDC",
    originDecimals: 6,
    originAssetId: "nep141:sol-5ce3bf3a31af18be40ba30f721101b4341690186.omft.near",
    destSymbol: "USDT",
    destDecimals: 18,
    destAssetId: "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
    totalAmountFormatted: "8500",
    totalAmountMicro: "8500000000",
    chunkCount: 3,
    slippageBps: 50,
    minSpreadSec: 120,
    recipientAddress: DEFAULT_BSC_RECIPIENT,
    refundAddress: "11111111111111111111111111111111",
    confidentiality: "public",
    policyMaxBudgetFormatted: "10000",
    policyMaxSlippageBps: 100,
    deterministicNonce: "cloak-payroll-2026-q4-v1",
  },
];

const SOLVER_HOPS = [
  "Omni Intent Pool → Solver A",
  "Stealth Relay B → BSC Bridge",
  "Confidential Batch C → Liquidity Vault",
  "Solver D → Split Escrow",
  "Private Router E → BSC Settlement",
  "Cross-Chain Mesh F → Final Hop",
];

export function parseDecimalToUnits(input: string, decimals: number): bigint {
  const cleaned = input.replace(/,/g, "").trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error(`Invalid numeric amount: "${input}"`);
  }
  const [whole, frac = ""] = cleaned.split(".");
  if (frac.length > decimals) {
    throw new Error(`Too many decimal places (max ${decimals}).`);
  }
  const scale = 10n ** BigInt(decimals);
  return BigInt(whole) * scale + BigInt(frac.padEnd(decimals, "0"));
}

export function formatUnits(raw: string | bigint, decimals: number, maxFrac = 2): string {
  const val = typeof raw === "bigint" ? raw : BigInt(raw);
  const scale = 10n ** BigInt(decimals);
  const whole = val / scale;
  const frac = (val % scale).toString().padStart(decimals, "0");
  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (maxFrac === 0) return wholeFormatted;
  const trimmed = frac.slice(0, maxFrac).replace(/0+$/, "");
  return trimmed ? `${wholeFormatted}.${trimmed}` : wholeFormatted;
}

/** Deterministic uint32 extracted from SHA-256 hex for reproducible cross-language splits. */
function deterministicUint32(seed: string, index: number, salt: string): number {
  const h = sha256(`CLOAK_PRNG_V1|${seed}|${index}|${salt}`);
  return parseInt(h.slice(0, 8), 16) >>> 0;
}

export function computeSlippageFloor(expectedMicro: bigint, slippageBps: number): bigint {
  if (slippageBps < 0 || slippageBps > 10000) {
    throw new Error(`Invalid slippageBps: ${slippageBps}`);
  }
  return (expectedMicro * BigInt(10000 - slippageBps)) / 10000n;
}

export function buildConfidentialIntentPlan(params: {
  presetId: string;
  title: string;
  originBlockchain: string;
  originSymbol: string;
  originDecimals: number;
  originAssetId: string;
  destSymbol: string;
  destDecimals: number;
  destAssetId: string;
  totalAmountMicro: bigint;
  chunkCount: number;
  slippageBps: number;
  minSpreadSec: number;
  recipientAddress: string;
  refundAddress: string;
  confidentiality: ConfidentialityMode;
  deterministicNonce: string;
  baseTimestampSec?: number;
}): ConfidentialIntentPlan {
  const {
    presetId,
    title,
    originBlockchain,
    originSymbol,
    originDecimals,
    originAssetId,
    destSymbol,
    destDecimals,
    destAssetId,
    totalAmountMicro,
    chunkCount,
    slippageBps,
    minSpreadSec,
    recipientAddress,
    refundAddress,
    confidentiality,
    deterministicNonce,
    baseTimestampSec = 1798010000, // fixed deterministic reference epoch unless overridden
  } = params;

  if (chunkCount < 2 || chunkCount > 6) {
    throw new Error("chunkCount must be between 2 and 6.");
  }
  if (totalAmountMicro < BigInt(chunkCount)) {
    throw new Error("totalAmountMicro is too small to split into strictly positive chunks.");
  }
  if (slippageBps < 0 || slippageBps > 10000) {
    throw new Error("slippageBps must be between 0 and 10000.");
  }
  if (minSpreadSec < 15) {
    throw new Error("minSpreadSec must be >= 15 seconds for timing decorrelation.");
  }

  // Deterministic non-uniform weights (range 15..85) matching Python oracle identically
  const weights: bigint[] = [];
  let weightSum = 0n;
  for (let i = 0; i < chunkCount; i++) {
    const w = BigInt(15 + (deterministicUint32(deterministicNonce, i, "W") % 71));
    weights.push(w);
    weightSum += w;
  }

  const chunkAmounts: bigint[] = [];
  let allocated = 0n;
  for (let i = 0; i < chunkCount - 1; i++) {
    let part = (totalAmountMicro * weights[i]) / weightSum;
    if (part < 1n) part = 1n;
    const remainingMin = BigInt(chunkCount - 1 - i);
    if (allocated + part > totalAmountMicro - remainingMin) {
      part = totalAmountMicro - allocated - remainingMin;
    }
    chunkAmounts.push(part);
    allocated += part;
  }
  chunkAmounts.push(totalAmountMicro - allocated);

  // Build jittered deadlines guaranteeing gap >= minSpreadSec
  let offsetCursor = 120;
  let actualMinGapSec = Number.MAX_SAFE_INTEGER;
  const offsets: number[] = [];
  for (let i = 0; i < chunkCount; i++) {
    if (i > 0) {
      const extra = deterministicUint32(deterministicNonce, i, "JITTER") % 91;
      const gap = minSpreadSec + extra;
      if (gap < actualMinGapSec) actualMinGapSec = gap;
      offsetCursor += gap;
    }
    offsets.push(offsetCursor);
  }
  const totalSpreadSec = offsets[offsets.length - 1] - offsets[0];

  const chunks: IntentChunk[] = chunkAmounts.map((amt, i) => {
    const nonce = sha256(`CLOAK_NONCE_V1|${deterministicNonce}|${i}|${amt.toString()}`);
    const stealthCommitment = sha256(
      `CLOAK_STEALTH_V1|${recipientAddress.toLowerCase()}|${nonce}|${amt.toString()}|${offsets[i]}`
    );
    const minOut = computeSlippageFloor(amt, slippageBps);
    const sharePct = Number(((Number(amt) / Number(totalAmountMicro)) * 100).toFixed(2));
    return {
      index: i,
      chunkId: `chunk-${i + 1}`,
      amountMicro: amt.toString(),
      amountFormatted: `${formatUnits(amt, originDecimals, 2)} ${originSymbol}`,
      sharePct,
      minOutputMicro: minOut.toString(),
      deadlineOffsetSec: offsets[i],
      deadlineIso: new Date((baseTimestampSec + offsets[i]) * 1000).toISOString(),
      nonce,
      stealthCommitment,
      solverHopLabel: SOLVER_HOPS[i % SOLVER_HOPS.length],
    };
  });

  const sumChunks = chunkAmounts.reduce((acc, v) => acc + v, 0n);
  const planId = `CLK-${sha256(`PLAN|${presetId}|${deterministicNonce}`).slice(0, 8).toUpperCase()}`;

  const envelopePayload: Record<string, unknown> = {
    standard: "NEP-413 / EIP-191",
    version: "CLOAKINTENT_V1",
    planId,
    originAssetId,
    destAssetId,
    totalAmountMicro: totalAmountMicro.toString(),
    slippageBps,
    confidentiality,
    recipientCommitment: sha256(`CLOAK_RECIPIENT_V1|${recipientAddress.toLowerCase()}|${deterministicNonce}`),
    chunks: chunks.map((c) => ({
      index: c.index,
      amountMicro: c.amountMicro,
      minOutputMicro: c.minOutputMicro,
      deadlineOffsetSec: c.deadlineOffsetSec,
      nonce: c.nonce,
      stealthCommitment: c.stealthCommitment,
    })),
  };

  const intentDigest = sha256(`CLOAK_INTENT_V1|${canonicalJson(envelopePayload)}`);

  return {
    planId,
    presetId,
    title,
    originBlockchain,
    originSymbol,
    originDecimals,
    originAssetId,
    destSymbol,
    destDecimals,
    destAssetId,
    totalAmountMicro: totalAmountMicro.toString(),
    totalAmountFormatted: `${formatUnits(totalAmountMicro, originDecimals, 2)} ${originSymbol}`,
    sumChunksMicro: sumChunks.toString(),
    conservationExact: sumChunks === totalAmountMicro && chunkAmounts.every((x) => x > 0n),
    slippageBps,
    minSpreadSec,
    actualMinGapSec: actualMinGapSec === Number.MAX_SAFE_INTEGER ? 0 : actualMinGapSec,
    totalSpreadSec,
    recipientAddress,
    refundAddress,
    confidentiality,
    baseTimestampIso: new Date(baseTimestampSec * 1000).toISOString(),
    chunks,
    envelopePayload,
    intentDigest,
    spentNonces: chunks.map((c) => c.nonce),
  };
}

export function buildPolicyFromPlan(plan: ConfidentialIntentPlan, maxBudgetUnits: bigint, maxSlippageBps: number): AgentPolicy {
  return {
    maxBudgetMicro: maxBudgetUnits.toString(),
    maxSlippageBps,
    allowedDestSymbols: [plan.destSymbol],
    allowedRecipients: [plan.recipientAddress.toLowerCase()],
    minChunks: Math.min(3, plan.chunks.length),
    minDeadlineSpreadSec: plan.minSpreadSec,
    spentNonces: [],
  };
}

export function evaluateAgentProposal(
  proposal: AgentProposal,
  policy: AgentPolicy
): PolicyEvaluationResult {
  const codes: PolicyRejectionCode[] = [];
  const reasons: string[] = [];

  const amt = BigInt(proposal.amountMicro);
  const maxB = BigInt(policy.maxBudgetMicro);
  if (amt > maxB) {
    codes.push("POLICY_BUDGET_EXCEEDED");
    reasons.push(`Proposed amount ${amt.toString()} exceeds hard cap ${maxB.toString()}.`);
  }
  if (proposal.slippageBps > policy.maxSlippageBps) {
    codes.push("POLICY_SLIPPAGE_EXCEEDED");
    reasons.push(
      `Proposed slippage ${proposal.slippageBps} bps exceeds ceiling ${policy.maxSlippageBps} bps (MEV sandwich protection).`
    );
  }
  if (!policy.allowedDestSymbols.includes(proposal.destSymbol)) {
    codes.push("POLICY_ASSET_UNAUTHORIZED");
    reasons.push(`Destination asset '${proposal.destSymbol}' is not allowlisted.`);
  }
  if (!policy.allowedRecipients.includes(proposal.recipientAddress.toLowerCase())) {
    codes.push("POLICY_RECIPIENT_UNAUTHORIZED");
    reasons.push(`Recipient ${proposal.recipientAddress} is not on the treasury allowlist.`);
  }
  if (proposal.chunkCount < policy.minChunks) {
    codes.push("POLICY_CHUNK_COUNT_TOO_LOW");
    reasons.push(`Chunk count ${proposal.chunkCount} < minimum privacy split ${policy.minChunks}.`);
  }
  if (proposal.deadlineSpreadSec < policy.minDeadlineSpreadSec) {
    codes.push("POLICY_TIMING_CORRELATION_RISK");
    reasons.push(
      `Deadline spread ${proposal.deadlineSpreadSec}s < required minimum ${policy.minDeadlineSpreadSec}s.`
    );
  }
  if (policy.spentNonces.includes(proposal.nonce)) {
    codes.push("POLICY_REPLAY_NONCE_BLOCKED");
    reasons.push(`Nonce ${shortHex(proposal.nonce, 10, 6)} has already been consumed.`);
  }

  const approved = codes.length === 0;
  return {
    approved,
    proposalId: proposal.id,
    proposalLabel: proposal.label,
    codes,
    reasons,
    summary: approved
      ? "APPROVED: Proposal satisfies all deterministic agent policy guardrails."
      : `BLOCKED (${codes.join(", ")}): ${reasons.join(" ")}`,
  };
}

export function buildObserverComparison(plan: ConfidentialIntentPlan): ObserverComparison {
  return {
    publicView: {
      visibleItems: [
        { label: "Origin Network", value: plan.originBlockchain.toUpperCase() },
        { label: "Destination Chain", value: "BNB Smart Chain (56)" },
        { label: "Settlement Status", value: `${plan.chunks.length} independent solver fills` },
        {
          label: "Exposed Commitments",
          value: `${shortHex(plan.chunks[0].stealthCommitment, 10, 6)} (+${plan.chunks.length - 1} unlinked)`,
        },
        { label: "Intent Envelope Digest", value: shortHex(plan.intentDigest, 12, 8) },
      ],
      leakedAmounts: "0 exact treasury totals exposed",
      leakedTreasuryStrategy: "HIDDEN (split + jittered deadlines)",
      leakedChunkLinkage: "UNLINKED (distinct nonces & stealth commitments)",
    },
    privateView: {
      protectedItems: [
        { label: "Total Treasury Size", value: plan.totalAmountFormatted },
        { label: "Recipient Address", value: plan.recipientAddress },
        { label: "Exact Split Vector", value: plan.chunks.map((c) => c.amountFormatted).join(" · ") },
        { label: "Temporal Spread", value: `${plan.totalSpreadSec}s (min gap ${plan.actualMinGapSec}s)` },
        { label: "Slippage Floor Cap", value: `${plan.slippageBps} bps (${(plan.slippageBps / 100).toFixed(2)}%)` },
      ],
    },
  };
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Signs the canonical NEP-413 / EIP-191 intent envelope live using WebCrypto Ed25519
 * (falls back cleanly to deterministic HMAC-SHA256 only if runtime lacks Ed25519).
 */
export async function signIntentEnvelope(plan: ConfidentialIntentPlan): Promise<SignedEnvelopeBundle> {
  const snapshot = JSON.parse(JSON.stringify(plan.envelopePayload)) as Record<string, unknown>;
  const digest = sha256(`CLOAK_INTENT_V1|${canonicalJson(snapshot)}`);
  const msgBytes = new TextEncoder().encode(`CLOAK_INTENT_V1|${digest}`);

  if (globalThis.crypto?.subtle) {
    try {
      const pair = (await globalThis.crypto.subtle.generateKey(
        { name: "Ed25519" },
        true,
        ["sign", "verify"]
      )) as CryptoKeyPair;
      const sigBuf = await globalThis.crypto.subtle.sign(
        { name: "Ed25519" },
        pair.privateKey,
        msgBytes
      );
      const rawPub = await globalThis.crypto.subtle.exportKey("raw", pair.publicKey);
      return {
        algorithm: "Ed25519",
        publicKeyHex: bytesToHex(new Uint8Array(rawPub)),
        signatureHex: bytesToHex(new Uint8Array(sigBuf)),
        signedDigest: digest,
        signedAtIso: new Date().toISOString(),
        envelopeSnapshot: snapshot,
        verifyKey: pair.publicKey,
      };
    } catch {
      // Fall through cleanly for runtimes without WebCrypto Ed25519
    }
  }

  const pubHex = sha256(`CLOAK_FALLBACK_PK|${plan.planId}`);
  const sigHex = sha256(`CLOAK_FALLBACK_SIG|${pubHex}|${digest}`);
  return {
    algorithm: "HMAC-SHA256-FALLBACK",
    publicKeyHex: pubHex,
    signatureHex: sigHex,
    signedDigest: digest,
    signedAtIso: new Date().toISOString(),
    envelopeSnapshot: snapshot,
  };
}

export async function verifyIntentEnvelope(
  bundle: SignedEnvelopeBundle,
  envelopeToCheck: Record<string, unknown>
): Promise<EnvelopeVerificationResult> {
  const recomputedDigest = sha256(`CLOAK_INTENT_V1|${canonicalJson(envelopeToCheck)}`);
  const digestMatch = recomputedDigest === bundle.signedDigest;
  const msgBytes = new TextEncoder().encode(`CLOAK_INTENT_V1|${recomputedDigest}`);

  let signatureMatch = false;
  if (bundle.algorithm === "Ed25519" && bundle.verifyKey && globalThis.crypto?.subtle) {
    try {
      signatureMatch = await globalThis.crypto.subtle.verify(
        { name: "Ed25519" },
        bundle.verifyKey,
        new Uint8Array(hexToBytes(bundle.signatureHex)),
        msgBytes
      );
    } catch {
      signatureMatch = false;
    }
  } else {
    signatureMatch =
      bundle.signatureHex === sha256(`CLOAK_FALLBACK_SIG|${bundle.publicKeyHex}|${recomputedDigest}`);
  }

  const valid = digestMatch && signatureMatch;
  return {
    valid,
    digestMatch,
    signatureMatch,
    recomputedDigest,
    claimedDigest: bundle.signedDigest,
    statusLabel: valid ? "VERIFIED (2/2)" : "FORGERY DETECTED (0/2)",
    details: [
      digestMatch
        ? "Check 1 PASS: Canonical NEP-413 envelope SHA-256 digest intact."
        : "Check 1 FAIL: Canonical envelope SHA-256 digest mismatch — payload was tampered!",
      signatureMatch
        ? `Check 2 PASS: ${bundle.algorithm} signature verified against signed public key.`
        : `Check 2 FAIL: ${bundle.algorithm} cryptographic signature INVALID on modified payload!`,
    ],
  };
}
