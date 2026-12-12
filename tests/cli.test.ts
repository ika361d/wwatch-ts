import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCli } from '../src/cli.ts';

const ADDRESS = `0x${'ab'.repeat(20)}`;

test('parseCli reads defaults', () => {
  const options = parseCli([ADDRESS]);
  assert.equal(options.rpc, 'http://localhost:8545');
  assert.equal(options.interval, 2000);
  assert.equal(options.count, 5);
  assert.equal(options.help, false);
});

test('parseCli rejects zero interval', () => {
  assert.throws(() => parseCli([ADDRESS, '--interval', '0']), /positive integer/);
});
