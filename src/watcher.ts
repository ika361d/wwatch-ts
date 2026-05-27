import { getBalance, type RpcFetch } from './rpc.ts';

export type BalanceSample = {
  at: number;
  wei: bigint;
  delta: bigint | null;
};

export type WatchOptions = {
  address: string;
  rpcUrl: string;
  intervalMs: number;
  iterations: number;
  fetchImpl?: RpcFetch;
  onSample?: (sample: BalanceSample) => void;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export function formatWei(wei: bigint): string {
  const negative = wei < 0n;
  const absolute = negative ? -wei : wei;
  const whole = absolute / 10n ** 18n;
  const fraction = absolute % 10n ** 18n;
  const fractionText = fraction.toString().padStart(18, '0').replace(/0+$/, '');
  const value = fractionText.length > 0 ? `${whole}.${fractionText}` : whole.toString();
  return negative ? `-${value}` : value;
}

export function describeSample(sample: BalanceSample): string {
  const balance = `${formatWei(sample.wei)} ETH`;
  if (sample.delta === null) {
    return `balance ${balance}`;
  }
  const delta = sample.delta < 0n ? -sample.delta : sample.delta;
  const sign = sample.delta < 0n ? '-' : '+';
  return `balance ${balance} (${sign}${formatWei(delta)} ETH)`;
}

export async function watchBalance(options: WatchOptions): Promise<BalanceSample[]> {
  if (!ADDRESS_PATTERN.test(options.address)) {
    throw new Error('address must be a 20-byte hex string');
  }
  if (!Number.isInteger(options.intervalMs) || options.intervalMs < 100) {
    throw new Error('intervalMs must be an integer of at least 100');
  }
  if (!Number.isInteger(options.iterations) || options.iterations < 1) {
    throw new Error('iterations must be an integer of at least 1');
  }

  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const samples: BalanceSample[] = [];
  let previous: bigint | null = null;

  for (let index = 0; index < options.iterations; index += 1) {
    const wei = await getBalance(options.address, options.rpcUrl, options.fetchImpl);
    const delta = previous === null ? null : wei - previous;
    const sample = { at: now(), wei, delta };
    samples.push(sample);
    options.onSample?.(sample);
    previous = wei;

    if (index + 1 < options.iterations) {
      await sleep(options.intervalMs);
    }
  }

  return samples;
}
