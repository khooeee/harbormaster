import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { RlvrConfig } from '../../shared/rlvr';
import { sshArgs, type Action } from '../../shared/sshArgs';
import type { RemoteJob } from '../../shared/trainingTarget';
import { shellEnv } from '../shellEnv/shellEnv';
import control from './worker/remote.py?raw';
import script from './worker/train.py?raw';

/** Only the two prepared splits are transferred. Keep SSH credentials on the client. */
export async function* upload(dir: string, args: string[]) {
  const train = path.join(dir, 'train.jsonl');
  const valid = path.join(dir, 'valid.jsonl');
  yield Buffer.from(JSON.stringify({ script, args, train: (await stat(train)).size, valid: (await stat(valid)).size }) + '\n');
  yield* createReadStream(train);
  yield* createReadStream(valid);
}

/** The dataset and, when continuing, its adapter. The worker extracts them on the SSH machine. */
export async function* uploadRlvr(body: {
  scripts: Record<string, string>;
  score: string;
  config: RlvrConfig;
  dataset: string | null;
  adapter: string | null;
}) {
  const dataset = body.dataset ? (await stat(body.dataset)).size : 0;
  const adapter = body.adapter ? (await stat(body.adapter)).size : 0;
  yield Buffer.from(JSON.stringify({
    kind: 'rlvr', scripts: body.scripts, score: body.score, config: body.config, dataset, adapter,
  }) + '\n');
  if (body.dataset) yield* createReadStream(body.dataset);
  if (body.adapter) yield* createReadStream(body.adapter);
}

export async function ssh(
  job: RemoteJob,
  action: Exclude<Action, 'serve'>,
  options: { offset?: number; input?: AsyncIterable<Buffer>; output?: string } = {},
): Promise<string> {
  const env = await shellEnv.get();
  const child = spawn('ssh', sshArgs(control, job, action, options.offset), { env });
  let output = '';
  let errors = '';
  child.stderr.setEncoding('utf8').on('data', (chunk) => { errors = (errors + chunk).slice(-2000); });
  const done = new Promise<void>((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${job.host}: ${errors.trim() || 'SSH connection closed.'}`));
    });
  });
  // Do not buffer potentially large adapter weights or example files.
  const receive = options.output
    ? pipeline(child.stdout, createWriteStream(options.output, { flags: 'wx', mode: 0o600 }))
    : (async () => {
        for await (const chunk of child.stdout.setEncoding('utf8')) {
          output += chunk;
          if (output.length > 1_000_000) throw new Error('Unexpected SSH output.');
        }
      })();
  const send = pipeline(options.input ?? [], child.stdin);
  try {
    await Promise.all([done, send, receive]);
    return output.trim();
  } catch (error) {
    child.kill();
    throw error;
  }
}

export function checkHost(host: string) {
  return ssh({ host, key: '0'.repeat(32) }, 'check');
}
