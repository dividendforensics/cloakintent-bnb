/**
 * Live NEAR Confidential Private Shard Authentication (Zero-Mock, Zero-API-Key).
 *
 * Implements the exact verified NEAR Intents User-Session auth flow:
 *   1. Queries live `intents.near::current_salt` from NEAR Mainnet RPC.
 *   2. Builds the exact 32-byte VersionedNonce:
 *        [0..3]  magic bytes 0x56 0x28 0xf6 0xc6
 *        [4]     version 0x00
 *        [5..8]  4-byte live intents.near salt
 *        [9..16] deadline_ns (uint64 LE)
 *        [17..24] start_time_ns (uint64 LE)
 *        [25..31] 7 cryptographically random bytes
 *   3. Signs canonical empty-intent ownership proof with an ephemeral secp256k1 key
 *      (ERC-191 personal_sign, recovery byte mapped 27/28 -> 0/1, Base58 encoded).
 *   4. Exchanges signature at LIVE POST https://1click.chaindefuser.com/v0/auth/authenticate
 *      for a 900s User-Session JWT (never exposed or logged in DOM/console!).
 *   5. Verifies live access to the NEAR Confidential Private Shard at
 *      GET https://1click.chaindefuser.com/v0/account/balances (HTTP 200).
 */

import { hexToBytes } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const ONE_CLICK_BASE = "https://1click.chaindefuser.com";
const NEAR_RPCS = ["https://free.rpc.fastnear.com", "https://rpc.mainnet.near.org"];
const FALLBACK_PROD_SALT = "252812b3";
const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export interface ConfidentialSessionProof {
  ok: boolean;
  authenticated: boolean;
  authHttpStatus: number;
  privateShardHttpStatus: number;
  saltHex: string;
  saltLive: boolean;
  saltRpcUrl: string;
  nonceHexPrefix: string;
  nonceBytes: number;
  signerAddress: string;
  expiresInSec: number;
  refreshExpiresInSec: number;
  jwtLengthBytes: number;
  balancesCount: number;
  latencyMs: number;
  message: string;
}

export function toBase58(bytes: Uint8Array): string {
  if (bytes.length === 0) return "";
  const digits = [0];
  for (let i = 0; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let out = "";
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) out += "1";
  for (let i = digits.length - 1; i >= 0; i--) out += BASE58_ALPHABET[digits[i]];
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Exact 32-byte NEAR Intents VersionedNonce layout verified against live production auth.
 */
export function buildVersionedNonceBytes(
  saltHex: string,
  nowMs: number,
  deadlineMs: number,
  randomBytes7?: Uint8Array
): Uint8Array {
  const cleanSalt = saltHex.replace(/^0x/i, "").trim();
  if (!/^[0-9a-fA-F]{8}$/.test(cleanSalt)) {
    throw new Error(`Expected 8-char hex salt (4 bytes), got "${saltHex}"`);
  }
  const nonce = new Uint8Array(32);
  // Magic bytes + version 0x00
  nonce[0] = 0x56;
  nonce[1] = 0x28;
  nonce[2] = 0xf6;
  nonce[3] = 0xc6;
  nonce[4] = 0x00;

  // 4-byte salt from intents.near::current_salt
  for (let i = 0; i < 4; i++) {
    nonce[5 + i] = parseInt(cleanSalt.slice(i * 2, i * 2 + 2), 16);
  }

  const dv = new DataView(nonce.buffer);
  dv.setBigUint64(9, BigInt(deadlineMs) * 1_000_000n, true);
  dv.setBigUint64(17, BigInt(nowMs) * 1_000_000n, true);

  const rand =
    randomBytes7 && randomBytes7.length === 7
      ? randomBytes7
      : crypto.getRandomValues(new Uint8Array(7));
  nonce.set(rand, 25);
  return nonce;
}

export async function fetchLiveIntentsSalt(): Promise<{
  saltHex: string;
  rpcUrl: string;
  live: boolean;
}> {
  for (const rpcUrl of NEAR_RPCS) {
    try {
      const resp = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "query",
          params: {
            request_type: "call_function",
            finality: "final",
            account_id: "intents.near",
            method_name: "current_salt",
            args_base64: "",
          },
        }),
      });
      if (!resp.ok) continue;
      const json = (await resp.json()) as { result?: { result?: number[] } };
      const bytes = json.result?.result;
      if (!Array.isArray(bytes) || bytes.length === 0) continue;
      const decoded = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes))) as string;
      if (typeof decoded === "string" && /^[0-9a-fA-F]{8}$/.test(decoded)) {
        return { saltHex: decoded.toLowerCase(), rpcUrl, live: true };
      }
    } catch {
      // Try next NEAR Mainnet RPC cleanly
    }
  }
  return { saltHex: FALLBACK_PROD_SALT, rpcUrl: "fallback-prod-salt", live: false };
}

export async function authenticateConfidentialShardSession(): Promise<ConfidentialSessionProof> {
  const t0 = performance.now();
  const saltInfo = await fetchLiveIntentsSalt();
  const nowMs = Date.now();
  const deadlineMs = nowMs + 5 * 60 * 1000;
  const nonceBytes = buildVersionedNonceBytes(saltInfo.saltHex, nowMs, deadlineMs);

  const account = privateKeyToAccount(generatePrivateKey());
  const signerAddress = account.address.toLowerCase();
  const payload = JSON.stringify({
    signer_id: signerAddress,
    verifying_contract: "intents.near",
    deadline: new Date(deadlineMs).toISOString(),
    nonce: bytesToBase64(nonceBytes),
    intents: [],
  });

  const sigHex = await account.signMessage({ message: payload });
  const sigBytes = new Uint8Array(hexToBytes(sigHex));
  if (sigBytes[64] >= 27) sigBytes[64] -= 27;
  const signature = `secp256k1:${toBase58(sigBytes)}`;

  try {
    const authResp = await fetch(`${ONE_CLICK_BASE}/v0/auth/authenticate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        signedData: {
          standard: "erc191",
          payload,
          signature,
        },
      }),
    });

    if (!authResp.ok) {
      const errBody = (await authResp.json().catch(() => ({}))) as { message?: string };
      return {
        ok: false,
        authenticated: false,
        authHttpStatus: authResp.status,
        privateShardHttpStatus: 0,
        saltHex: saltInfo.saltHex,
        saltLive: saltInfo.live,
        saltRpcUrl: saltInfo.rpcUrl,
        nonceHexPrefix: `0x${bytesToHex(nonceBytes.slice(0, 9))}`,
        nonceBytes: nonceBytes.length,
        signerAddress,
        expiresInSec: 0,
        refreshExpiresInSec: 0,
        jwtLengthBytes: 0,
        balancesCount: 0,
        latencyMs: Number((performance.now() - t0).toFixed(1)),
        message: `Auth HTTP ${authResp.status}: ${errBody.message ?? "Authentication failed"}`,
      };
    }

    const authJson = (await authResp.json()) as {
      accessToken: string;
      expiresIn: number;
      refreshExpiresIn: number;
    };

    // Immediately verify live Confidential Private Shard read using User-Session JWT (in-memory only!)
    const balResp = await fetch(`${ONE_CLICK_BASE}/v0/account/balances`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${authJson.accessToken}`,
      },
    });

    let balancesCount = 0;
    if (balResp.ok) {
      const balJson = (await balResp.json()) as { balances?: unknown[] };
      balancesCount = Array.isArray(balJson.balances) ? balJson.balances.length : 0;
    }

    // Zero-secret discipline: discard raw JWT immediately, return metadata proof only.
    const jwtLen = authJson.accessToken.length;
    const latencyMs = Number((performance.now() - t0).toFixed(1));
    return {
      ok: balResp.ok,
      authenticated: true,
      authHttpStatus: authResp.status,
      privateShardHttpStatus: balResp.status,
      saltHex: saltInfo.saltHex,
      saltLive: saltInfo.live,
      saltRpcUrl: saltInfo.rpcUrl,
      nonceHexPrefix: `0x${bytesToHex(nonceBytes.slice(0, 9))}`,
      nonceBytes: nonceBytes.length,
      signerAddress,
      expiresInSec: authJson.expiresIn,
      refreshExpiresInSec: authJson.refreshExpiresIn,
      jwtLengthBytes: jwtLen,
      balancesCount,
      latencyMs,
      message: `Live NEAR Confidential Private Shard authenticated (auth HTTP ${authResp.status}, balances HTTP ${balResp.status}, ${latencyMs} ms). Raw JWT discarded in memory.`,
    };
  } catch (err) {
    return {
      ok: false,
      authenticated: false,
      authHttpStatus: 0,
      privateShardHttpStatus: 0,
      saltHex: saltInfo.saltHex,
      saltLive: saltInfo.live,
      saltRpcUrl: saltInfo.rpcUrl,
      nonceHexPrefix: `0x${bytesToHex(nonceBytes.slice(0, 9))}`,
      nonceBytes: nonceBytes.length,
      signerAddress,
      expiresInSec: 0,
      refreshExpiresInSec: 0,
      jwtLengthBytes: 0,
      balancesCount: 0,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      message: `Network error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
