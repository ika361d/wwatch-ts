import test from 'node:test';
import assert from 'node:assert/strict';
import { describeSample, formatWei, watchBalance } from '../src/watcher.ts';
import { hexToBigInt } from '../src/rpc.ts';

const ADDRESS = `0x${'ab'.repeat(20)}`;

function fakeFetch(values: bigint[]) {
  let index = 0;
  return async () => {
    const value = values[index];
    index += 1;
    if (value === undefined) {
      throw new Error('no fake balance left');
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        result: `0x${value.toString(16)}`,
      }),
    };
  };
}

test('formatWei prints whole and fractional ether', () => {
  assert.equal(formatWei(0n), '0');
  assert.equal(formatWei(1_500_000_000_000_000_000n), '1.5');
  assert.equal(formatWei(1n), '0.000000000000000001');
  assert.equal(formatWei(-2_250_000_000_000_000_000n), '-2.25');
});

test('describeSample includes a signed delta after the first sample', () => {
  assert.equal(describeSample({ at: 1, wei: 10n, delta: null }), 'balance 0.00000000000000001 ETH');
  assert.equal(describeSample({ at: 2, wei: 15n, delta: 5n }), 'balance 0.000000000000000015 ETH (+0.000000000000000005 ETH)');
  assert.equal(describeSample({ at: 3, wei: 12n, delta: -3n }), 'balance 0.000000000000000012 ETH (-0.000000000000000003 ETH)');
});

test('watchBalance records first balance and later deltas', async () => {
  const samples = await watchBalance({
    address: ADDRESS,
    rpcUrl: 'http://localhost:8545',
    intervalMs: 100,
    iterations: 3,
    fetchImpl: fakeFetch([
      1_000_000_000_000_000_000n,
      1_500_000_000_000_000_000n,
      1_250_000_000_000_000_000n,
    ]),
    sleep: async () => {},
    now: () => 42,
  });

  assert.equal(samples.length, 3);
  assert.equal(samples[0].delta, null);
  assert.equal(samples[1].delta, 500_000_000_000_000_000n);
  assert.equal(samples[2].delta, -250_000_000_000_000_000n);
});

test('watchBalance rejects malformed addresses', async () => {
  await assert.rejects(
    () => watchBalance({ address: '0x1234', rpcUrl: 'http://localhost:8545', intervalMs: 100, iterations: 1 }),
    /20-byte hex string/,
  );
});

test('hexToBigInt rejects non-hex values', () => {
  assert.throws(() => hexToBigInt('1234'), /hex quantity/);
});
