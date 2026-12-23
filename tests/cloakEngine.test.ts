import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  INTENT_PRESETS,
  buildConfidentialIntentPlan,
  buildPolicyFromPlan,
  computeSlippageFloor,
  evaluateAgentProposal,
  parseDecimalToUnits,
  signIntentEnvelope,
  verifyIntentEnvelope,
} from "../src/core/cloakEngine";
import { buildSdkQuoteRequest } from "../src/core/nearOneClick";
import { buildVersionedNonceBytes, toBase58 } from "../src/core/nearConfidentialAuth";
import { QuoteRequest } from "@defuse-protocol/one-click-sdk-typescript";

describe("CloakIntent BNB — Cryptographic Splitter, Policy Firewall & NEAR 1Click SDK", () => {
  it("preserves exact micro-unit conservation and deadline spread across 200 fuzzed splits", () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 1_000n, max: 500_000_000_000n }),
        fc.integer({ min: 2, max: 6 }),
        fc.integer({ min: 15, max: 300 }),
        fc.integer({ min: 0, max: 500 }),
        fc.string({ minLength: 1, maxLength: 18 }),
        (total, chunkCount, minSpread, bps, seed) => {
          const plan = buildConfidentialIntentPlan({
            presetId: "fuzz",
            title: "Fuzz Split",
            originBlockchain: "near",
            originSymbol: "USDC",
            originDecimals: 6,
            originAssetId: "nep141:usdc",
            destSymbol: "USDT",
            destDecimals: 18,
            destAssetId: "nep245:bsc-usdt",
            totalAmountMicro: total,
            chunkCount,
            slippageBps: bps,
            minSpreadSec: minSpread,
            recipientAddress: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
            refundAddress: "treasury.near",
            confidentiality: "public",
            deterministicNonce: seed,
          });
          expect(plan.conservationExact).toBe(true);
          expect(plan.sumChunksMicro).toBe(total.toString());
          expect(plan.actualMinGapSec).toBeGreaterThanOrEqual(minSpread);
          expect(new Set(plan.spentNonces).size).toBe(chunkCount);
          for (const c of plan.chunks) {
            expect(BigInt(c.amountMicro)).toBeGreaterThan(0n);
            const expectedFloor = computeSlippageFloor(BigInt(c.amountMicro), bps);
            expect(BigInt(c.minOutputMicro)).toBe(expectedFloor);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("blocks prompt-injection budget drain, MEV sandwich slippage, unauthorized recipient, and replay nonce", () => {
    const p = INTENT_PRESETS[0];
    const plan = buildConfidentialIntentPlan({
      presetId: p.id,
      title: p.label,
      originBlockchain: p.originBlockchain,
      originSymbol: p.originSymbol,
      originDecimals: p.originDecimals,
      originAssetId: p.originAssetId,
      destSymbol: p.destSymbol,
      destDecimals: p.destDecimals,
      destAssetId: p.destAssetId,
      totalAmountMicro: BigInt(p.totalAmountMicro),
      chunkCount: p.chunkCount,
      slippageBps: p.slippageBps,
      minSpreadSec: p.minSpreadSec,
      recipientAddress: p.recipientAddress,
      refundAddress: p.refundAddress,
      confidentiality: p.confidentiality,
      deterministicNonce: p.deterministicNonce,
    });
    const policy = buildPolicyFromPlan(
      plan,
      parseDecimalToUnits(p.policyMaxBudgetFormatted, p.originDecimals),
      p.policyMaxSlippageBps
    );
    policy.spentNonces = [plan.chunks[0].nonce];

    const drain = evaluateAgentProposal(
      {
        id: "atk-1",
        label: "Prompt Injection Drain",
        description: "Injected override",
        amountMicro: parseDecimalToUnits("75000", 6).toString(),
        slippageBps: 50,
        destSymbol: "USDT",
        recipientAddress: p.recipientAddress,
        chunkCount: 4,
        deadlineSpreadSec: 300,
        nonce: "fresh-nonce-1",
      },
      policy
    );
    expect(drain.approved).toBe(false);
    expect(drain.codes).toContain("POLICY_BUDGET_EXCEEDED");

    const mev = evaluateAgentProposal(
      {
        id: "atk-2",
        label: "MEV Sandwich Slippage",
        description: "Wide slippage",
        amountMicro: parseDecimalToUnits("5000", 6).toString(),
        slippageBps: 850,
        destSymbol: "USDT",
        recipientAddress: p.recipientAddress,
        chunkCount: 4,
        deadlineSpreadSec: 300,
        nonce: "fresh-nonce-2",
      },
      policy
    );
    expect(mev.approved).toBe(false);
    expect(mev.codes).toContain("POLICY_SLIPPAGE_EXCEEDED");

    const unauth = evaluateAgentProposal(
      {
        id: "atk-3",
        label: "Unauthorized Recipient",
        description: "Attacker address",
        amountMicro: parseDecimalToUnits("5000", 6).toString(),
        slippageBps: 50,
        destSymbol: "USDT",
        recipientAddress: "0x000000000000000000000000000000000000dead",
        chunkCount: 4,
        deadlineSpreadSec: 300,
        nonce: "fresh-nonce-3",
      },
      policy
    );
    expect(unauth.approved).toBe(false);
    expect(unauth.codes).toContain("POLICY_RECIPIENT_UNAUTHORIZED");

    const replay = evaluateAgentProposal(
      {
        id: "atk-4",
        label: "Replay Nonce",
        description: "Spent nonce reuse",
        amountMicro: parseDecimalToUnits("5000", 6).toString(),
        slippageBps: 50,
        destSymbol: "USDT",
        recipientAddress: p.recipientAddress,
        chunkCount: 4,
        deadlineSpreadSec: 300,
        nonce: plan.chunks[0].nonce,
      },
      policy
    );
    expect(replay.approved).toBe(false);
    expect(replay.codes).toContain("POLICY_REPLAY_NONCE_BLOCKED");
  });

  it("signs NEP-413 envelope with WebCrypto Ed25519 and catches +1 USDT forgery", async () => {
    const p = INTENT_PRESETS[0];
    const plan = buildConfidentialIntentPlan({
      presetId: p.id,
      title: p.label,
      originBlockchain: p.originBlockchain,
      originSymbol: p.originSymbol,
      originDecimals: p.originDecimals,
      originAssetId: p.originAssetId,
      destSymbol: p.destSymbol,
      destDecimals: p.destDecimals,
      destAssetId: p.destAssetId,
      totalAmountMicro: BigInt(p.totalAmountMicro),
      chunkCount: p.chunkCount,
      slippageBps: p.slippageBps,
      minSpreadSec: p.minSpreadSec,
      recipientAddress: p.recipientAddress,
      refundAddress: p.refundAddress,
      confidentiality: p.confidentiality,
      deterministicNonce: p.deterministicNonce,
    });
    const signed = await signIntentEnvelope(plan);
    const okVerify = await verifyIntentEnvelope(signed, signed.envelopeSnapshot);
    expect(okVerify.valid).toBe(true);
    expect(okVerify.digestMatch).toBe(true);
    expect(okVerify.signatureMatch).toBe(true);

    const tampered = JSON.parse(JSON.stringify(signed.envelopeSnapshot)) as Record<string, unknown>;
    tampered.totalAmountMicro = (BigInt(String(tampered.totalAmountMicro)) + 1_000_000n).toString();
    const badVerify = await verifyIntentEnvelope(signed, tampered);
    expect(badVerify.valid).toBe(false);
    expect(badVerify.digestMatch).toBe(false);
    expect(badVerify.signatureMatch).toBe(false);
  });

  it("builds official @defuse-protocol/one-click-sdk-typescript QuoteRequest cleanly", () => {
    const req = buildSdkQuoteRequest({
      originAssetId: INTENT_PRESETS[0].originAssetId,
      destAssetId: INTENT_PRESETS[0].destAssetId,
      amountMicro: "10000000",
      slippageBps: 75,
      refundTo: "treasury.near",
      recipient: INTENT_PRESETS[0].recipientAddress,
      confidentiality: "advanced",
    });
    expect(req.dry).toBe(true);
    expect(req.swapType).toBe(QuoteRequest.swapType.EXACT_INPUT);
    expect(req.confidentiality).toBe(QuoteRequest.confidentiality.ADVANCED);
  });

  it("constructs exact 32-byte NEAR VersionedNonce and Base58 encoding for live private shard auth", () => {
    const nowMs = 1798010000000;
    const deadlineMs = nowMs + 300_000;
    const fixedRand = new Uint8Array([1, 2, 3, 4, 5, 6, 7]);
    const nonce = buildVersionedNonceBytes("252812b3", nowMs, deadlineMs, fixedRand);
    expect(nonce.length).toBe(32);
    expect(Array.from(nonce.slice(0, 5))).toEqual([0x56, 0x28, 0xf6, 0xc6, 0x00]);
    expect(Array.from(nonce.slice(5, 9))).toEqual([0x25, 0x28, 0x12, 0xb3]);
    const dv = new DataView(nonce.buffer);
    expect(dv.getBigUint64(9, true)).toBe(BigInt(deadlineMs) * 1_000_000n);
    expect(dv.getBigUint64(17, true)).toBe(BigInt(nowMs) * 1_000_000n);
    expect(Array.from(nonce.slice(25, 32))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(toBase58(new Uint8Array([0, 0, 1]))).toBe("112");
  });
});
