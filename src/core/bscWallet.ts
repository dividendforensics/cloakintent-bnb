/**
 * Optional MetaMask EIP-191 signer + live BSC Testnet (97) PublicNode RPC ping.
 */

export const BSC_TESTNET_RPC = "https://bsc-testnet-rpc.publicnode.com";

export interface BscRpcStatus {
  ok: boolean;
  chainId: number;
  blockNumber: number;
  gasPriceGwei: string;
  latencyMs: number;
  endpoint: string;
  error?: string;
}

export interface WalletSignResult {
  ok: boolean;
  address?: string;
  signature?: string;
  message: string;
}

interface EthereumProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

export async function pingBscTestnetRpc(): Promise<BscRpcStatus> {
  const t0 = performance.now();
  try {
    const res = await fetch(BSC_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([
        { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] },
        { jsonrpc: "2.0", id: 2, method: "eth_blockNumber", params: [] },
        { jsonrpc: "2.0", id: 3, method: "eth_gasPrice", params: [] },
      ]),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const payload = (await res.json()) as Array<{ id: number; result?: string }>;
    const byId = new Map(payload.map((item) => [item.id, item.result ?? "0x0"]));
    const chainId = Number(BigInt(byId.get(1) ?? "0x0"));
    const blockNumber = Number(BigInt(byId.get(2) ?? "0x0"));
    const gasWei = BigInt(byId.get(3) ?? "0x0");
    const gasGwei = (Number(gasWei) / 1e9).toFixed(2);
    return {
      ok: true,
      chainId,
      blockNumber,
      gasPriceGwei: gasGwei,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      endpoint: BSC_TESTNET_RPC,
    };
  } catch (err) {
    return {
      ok: false,
      chainId: 97,
      blockNumber: 0,
      gasPriceGwei: "0.00",
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      endpoint: BSC_TESTNET_RPC,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function signDigestWithMetaMask(digestHex: string): Promise<WalletSignResult> {
  const eth = (globalThis as { ethereum?: EthereumProvider }).ethereum;
  if (!eth) {
    return {
      ok: false,
      message:
        "MetaMask is not detected in this browser. Live Ed25519 WebCrypto envelope signing works 100% locally above without a wallet.",
    };
  }
  try {
    const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
    const address = accounts[0];
    if (!address) {
      return { ok: false, message: "No wallet account returned by MetaMask." };
    }
    const sig = (await eth.request({
      method: "personal_sign",
      params: [`CloakIntent BNB NEP-413/EIP-191 Digest:\n0x${digestHex}`, address],
    })) as string;
    return {
      ok: true,
      address,
      signature: sig,
      message: `Signed live with MetaMask (${address.slice(0, 6)}...${address.slice(-4)}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Wallet signing cancelled.",
    };
  }
}
