export type RpcFetch = (
  input: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

export type RpcErrorBody = {
  code: number;
  message: string;
};

export type RpcResponse = {
  jsonrpc: '2.0';
  id: number;
  result?: string;
  error?: RpcErrorBody;
};

export class RpcCallError extends Error {
  readonly code: number;

  constructor(message: string, code: number) {
    super(message);
    this.name = 'RpcCallError';
    this.code = code;
  }
}

export function hexToBigInt(value: string): bigint {
  if (!/^0x[0-9a-fA-F]+$/.test(value)) {
    throw new Error(`expected a hex quantity, received ${value}`);
  }
  return BigInt(value);
}

export async function getBalance(
  address: string,
  rpcUrl: string,
  fetchImpl: RpcFetch = fetch as unknown as RpcFetch,
): Promise<bigint> {
  const payload = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'eth_getBalance',
    params: [address, 'latest'],
  });

  const response = await fetchImpl(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: payload,
  });

  if (!response.ok) {
    throw new Error(`RPC request failed with HTTP ${response.status}`);
  }

  const body = JSON.parse(await response.text()) as RpcResponse;
  if (body.error) {
    throw new RpcCallError(body.error.message, body.error.code);
  }
  if (typeof body.result !== 'string') {
    throw new Error('RPC response did not include a hex balance');
  }

  return hexToBigInt(body.result);
}
