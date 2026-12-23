/**
 * Exports canonical CloakIntent BNB fixture for independent Python differential oracle.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { INTENT_PRESETS, buildConfidentialIntentPlan } from "../src/core/cloakEngine";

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

const outPath = resolve("verification/oracle-fixture.json");
writeFileSync(outPath, JSON.stringify(plan, null, 2), "utf-8");
console.log(`FIXTURE_EXPORTED=${outPath}`);
console.log(`INTENT_DIGEST=${plan.intentDigest}`);
console.log(`CHUNKS=${plan.chunks.length} SUM=${plan.sumChunksMicro}`);
