#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { describeSample, watchBalance } from './watcher.ts';

const HELP = `Usage: wwatch <address> --rpc <url> [--interval <ms>] [--count <n>]

Options:
  --rpc <url>       JSON-RPC endpoint (default: http://localhost:8545)
  --interval <ms>   Delay between polls (default: 2000)
  --count <n>       Number of polls to take (default: 5)
  -h, --help        Show this help
`;

type CliOptions = {
  address: string;
  rpc: string;
  interval: number;
  count: number;
  help: boolean;
};

function positiveInteger(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
}

export function parseCli(argv: string[]): CliOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      rpc: { type: 'string', default: 'http://localhost:8545' },
      interval: { type: 'string', default: '2000' },
      count: { type: 'string', default: '5' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    return { address: '', rpc: '', interval: 0, count: 0, help: true };
  }
  if (positionals.length !== 1) {
    throw new Error('provide exactly one address');
  }

  return {
    address: positionals[0],
    rpc: values.rpc as string,
    interval: positiveInteger(values.interval as string, 'interval'),
    count: positiveInteger(values.count as string, 'count'),
    help: false,
  };
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  let options: CliOptions;
  try {
    options = parseCli(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`wwatch: ${message}`);
    console.error(HELP);
    return 2;
  }

  if (options.help) {
    console.log(HELP);
    return 0;
  }

  try {
    let sampleNumber = 0;
    await watchBalance({
      address: options.address,
      rpcUrl: options.rpc,
      intervalMs: options.interval,
      iterations: options.count,
      onSample: (sample) => {
        sampleNumber += 1;
        console.log(`sample ${sampleNumber} ${describeSample(sample)}`);
      },
    });
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`wwatch: ${message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
