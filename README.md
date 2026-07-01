# wwatch-ts

A small TypeScript utility for watching one Ethereum-style address over a stub JSON-RPC endpoint. It polls `eth_getBalance`, prints each reading, and shows the change from the previous sample. This is a learning project: the RPC layer is deliberately thin so the polling and delta logic stay easy to follow.

## What it does

- Accepts a 20-byte hex address and an RPC URL.
- Calls `eth_getBalance` with the `latest` block tag.
- Converts the hex wei result to a bigint.
- Logs the first balance without a delta, then a signed delta for later samples.
- Stops after `--count` polls; the default is 5.
- Rejects malformed addresses, non-hex balances, and intervals below 100 ms.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 0xabc... --rpc http://localhost:8545 --interval 2000 --count 3
```

The installed command is named `wwatch`:

```sh
wwatch 0xabc... --rpc http://localhost:8545
```

Sample output:

```text
sample 1 balance 1.5 ETH
sample 2 balance 1.75 ETH (+0.25 ETH)
sample 3 balance 1.25 ETH (-0.5 ETH)
```

## Caveats

- The RPC endpoint must answer JSON-RPC POST requests; no authentication is built in.
- Balances are formatted as ether with up to 18 decimal places.
- Polling is sequential, so a slow RPC call delays the next interval.
- This is not a production indexer and does not persist history.

## Tests

```sh
npm test
```

The tests use `node:test` and a fake fetch function, so they do not need a live node.
