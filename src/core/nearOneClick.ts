/**
 * Official @defuse-protocol/one-click-sdk-typescript@0.1.26 adapter.
 * Connects directly to https://1click.chaindefuser.com (zero API key for dry quotes & tokens).
 * Supports confidential intent modes: public (live unauthenticated), basic / advanced (bearer auth).
 */

import {
  OneClickService,
  OpenAPI,
  QuoteRequest,
  type TokenResponse,
} from "@defuse-protocol/one-click-sdk-typescript";
import type { ConfidentialityMode } from "./cloakEngine";

export const ONE_CLICK_BASE_URL = "https://1click.chaindefuser.com";
export const ONE_CLICK_SDK_VERSION = "0.1.26";

OpenAPI.BASE = ONE_CLICK_BASE_URL;

export interface LiveTokenCatalog {
  source: "LIVE_1CLICK_API" | "OFFLINE_SNAPSHOT";
  totalTokens: number;
  bscTokens: TokenResponse[];
  originTokens: TokenResponse[];
  fetchedAtIso: string;
  latencyMs: number;
  error?: string;
}

export interface LiveQuoteResult {
  ok: boolean;
  source: "LIVE_1CLICK_API" | "AUTH_REQUIRED" | "FALLBACK_ERROR";
  httpStatus?: number;
  confidentiality: ConfidentialityMode;
  originAssetId: string;
  destAssetId: string;
  amountInFormatted: string;
  amountInUsd: string;
  amountOutFormatted: string;
  amountOutUsd: string;
  minAmountOut: string;
  timeEstimateSec: number;
  withdrawFee?: string;
  refundFee?: string;
  latencyMs: number;
  message: string;
}

const OFFLINE_SNAPSHOT_TOKENS: TokenResponse[] = [
  {
    assetId: "nep141:17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1",
    decimals: 6,
    blockchain: "near" as TokenResponse["blockchain"],
    symbol: "USDC",
    price: 1.0,
    priceUpdatedAt: "2026-12-22T00:00:00.000Z",
    contractAddress: "17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1",
  },
  {
    assetId: "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
    decimals: 18,
    blockchain: "bsc" as TokenResponse["blockchain"],
    symbol: "USDT",
    price: 1.0,
    priceUpdatedAt: "2026-12-22T00:00:00.000Z",
    contractAddress: "0x55d398326f99059ff775485246999027b3197955",
  },
  {
    assetId: "nep141:bnb.omdep.near",
    decimals: 18,
    blockchain: "bsc" as TokenResponse["blockchain"],
    symbol: "BNB",
    price: 441.69,
    priceUpdatedAt: "2026-12-22T00:00:00.000Z",
  },
  {
    assetId: "nep141:arb-0xaf88d065e77c8cc2239327c5edb3a432268e5831.omft.near",
    decimals: 6,
    blockchain: "arb" as TokenResponse["blockchain"],
    symbol: "USDC",
    price: 1.0,
    priceUpdatedAt: "2026-12-23T00:00:00.000Z",
  },
  {
    assetId: "nep141:sol-5ce3bf3a31af18be40ba30f721101b4341690186.omft.near",
    decimals: 6,
    blockchain: "sol" as TokenResponse["blockchain"],
    symbol: "USDC",
    price: 1.0,
    priceUpdatedAt: "2026-12-23T00:00:00.000Z",
  },
];

export function buildSdkQuoteRequest(params: {
  originAssetId: string;
  destAssetId: string;
  amountMicro: string;
  slippageBps: number;
  refundTo: string;
  recipient: string;
  confidentiality: ConfidentialityMode;
  deadlineIso?: string;
}): QuoteRequest {
  const confMap: Record<ConfidentialityMode, QuoteRequest.confidentiality> = {
    public: QuoteRequest.confidentiality.PUBLIC,
    basic: QuoteRequest.confidentiality.BASIC,
    advanced: QuoteRequest.confidentiality.ADVANCED,
  };
  return {
    dry: true,
    swapType: QuoteRequest.swapType.EXACT_INPUT,
    slippageTolerance: params.slippageBps,
    originAsset: params.originAssetId,
    depositType: QuoteRequest.depositType.ORIGIN_CHAIN,
    destinationAsset: params.destAssetId,
    amount: params.amountMicro,
    refundTo: params.refundTo,
    refundType: QuoteRequest.refundType.ORIGIN_CHAIN,
    recipient: params.recipient,
    recipientType: QuoteRequest.recipientType.DESTINATION_CHAIN,
    deadline: params.deadlineIso ?? new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    confidentiality: confMap[params.confidentiality],
  };
}

export async function fetchLiveCrossChainTokens(): Promise<LiveTokenCatalog> {
  const t0 = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    OpenAPI.BASE = ONE_CLICK_BASE_URL;
    OpenAPI.TOKEN = undefined;
    const req = OneClickService.getTokens();
    req.catch(() => {});
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        try {
          req.cancel();
        } catch {
          // ignore cancellation errors
        }
        reject(new Error("1Click /v0/tokens request timed out (5s)"));
      }, 5000);
    });
    const all = await Promise.race([req, timeoutPromise]);
    const bsc = all.filter((t) => String(t.blockchain).toLowerCase() === "bsc");
    const origins = all.filter((t) =>
      ["near", "eth", "arb", "sol", "base"].includes(String(t.blockchain).toLowerCase()) &&
      !String(t.symbol).includes("DEPRECATED")
    );
    return {
      source: "LIVE_1CLICK_API",
      totalTokens: all.length,
      bscTokens: bsc,
      originTokens: origins,
      fetchedAtIso: new Date().toISOString(),
      latencyMs: Number((performance.now() - t0).toFixed(1)),
    };
  } catch (err) {
    return {
      source: "OFFLINE_SNAPSHOT",
      totalTokens: OFFLINE_SNAPSHOT_TOKENS.length,
      bscTokens: OFFLINE_SNAPSHOT_TOKENS.filter((t) => String(t.blockchain) === "bsc"),
      originTokens: OFFLINE_SNAPSHOT_TOKENS.filter((t) => String(t.blockchain) !== "bsc"),
      fetchedAtIso: new Date().toISOString(),
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      error: err instanceof Error ? err.message : "Network unavailable",
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchLiveDryQuote(params: {
  originAssetId: string;
  destAssetId: string;
  amountMicro: string;
  slippageBps: number;
  refundTo: string;
  recipient: string;
  confidentiality: ConfidentialityMode;
  authToken?: string;
}): Promise<LiveQuoteResult> {
  const t0 = performance.now();
  const reqBody = buildSdkQuoteRequest(params);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (params.authToken && params.authToken.trim()) {
      headers["X-API-Key"] = params.authToken.trim();
    }
    const resp = await fetch(`${ONE_CLICK_BASE_URL}/v0/quote`, {
      method: "POST",
      headers,
      body: JSON.stringify(reqBody),
      signal: controller.signal,
    });
    const latencyMs = Number((performance.now() - t0).toFixed(1));
    if (resp.status === 401 && params.confidentiality !== "public") {
      return {
        ok: false,
        source: "AUTH_REQUIRED",
        httpStatus: 401,
        confidentiality: params.confidentiality,
        originAssetId: params.originAssetId,
        destAssetId: params.destAssetId,
        amountInFormatted: "-",
        amountInUsd: "-",
        amountOutFormatted: "-",
        amountOutUsd: "-",
        minAmountOut: "-",
        timeEstimateSec: 0,
        latencyMs,
        message: `NEAR 1Click API returned HTTP 401 for confidentiality="${params.confidentiality}". Supply a user auth token for confidential quotes, or switch to "public" for live unauthenticated solver quotes.`,
      };
    }
    if (!resp.ok) {
      const errJson = (await resp.json().catch(() => ({}))) as { message?: string };
      return {
        ok: false,
        source: "FALLBACK_ERROR",
        httpStatus: resp.status,
        confidentiality: params.confidentiality,
        originAssetId: params.originAssetId,
        destAssetId: params.destAssetId,
        amountInFormatted: "-",
        amountInUsd: "-",
        amountOutFormatted: "-",
        amountOutUsd: "-",
        minAmountOut: "-",
        timeEstimateSec: 0,
        latencyMs,
        message: `1Click API HTTP ${resp.status}: ${errJson.message ?? "Quote request failed."}`,
      };
    }
    const payload = (await resp.json()) as {
      quote?: {
        amountInFormatted?: string;
        amountInUsd?: string;
        amountOutFormatted?: string;
        amountOutUsd?: string;
        minAmountOut?: string;
        timeEstimate?: number;
        withdrawFee?: string;
        refundFee?: string;
      };
    };
    const q = payload.quote ?? {};
    return {
      ok: true,
      source: "LIVE_1CLICK_API",
      httpStatus: resp.status,
      confidentiality: params.confidentiality,
      originAssetId: params.originAssetId,
      destAssetId: params.destAssetId,
      amountInFormatted: q.amountInFormatted ?? "-",
      amountInUsd: q.amountInUsd ?? "-",
      amountOutFormatted: q.amountOutFormatted ?? "-",
      amountOutUsd: q.amountOutUsd ?? "-",
      minAmountOut: q.minAmountOut ?? "-",
      timeEstimateSec: Number(q.timeEstimate ?? 0),
      withdrawFee: q.withdrawFee,
      refundFee: q.refundFee,
      latencyMs,
      message: `Live NEAR 1Click solver quote received (HTTP ${resp.status}, ${latencyMs} ms, ETA ${q.timeEstimate ?? 0}s).`,
    };
  } catch (err) {
    return {
      ok: false,
      source: "FALLBACK_ERROR",
      confidentiality: params.confidentiality,
      originAssetId: params.originAssetId,
      destAssetId: params.destAssetId,
      amountInFormatted: "-",
      amountInUsd: "-",
      amountOutFormatted: "-",
      amountOutUsd: "-",
      minAmountOut: "-",
      timeEstimateSec: 0,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      message: `Network error calling 1Click API: ${err instanceof Error ? err.message : String(err)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}
