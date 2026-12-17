import { validHost, type RemoteJob } from './trainingTarget.ts';

export type Action = 'check' | 'start' | 'status' | 'stop' | 'config' | 'weights' | 'serve' | 'delete';

/** Only the bundled helper, fixed action and validated identifiers enter the remote shell.
 * Send all user data (including the model name) through stdin. */
export function sshArgs(script: string, job: RemoteJob, action: Action, value = 0): string[] {
  if (!validHost(job.host)) throw new Error('Use an SSH alias, hostname or user@host.');
  if (!/^[a-f0-9]{32}$/.test(job.key)) throw new Error('Invalid remote job key.');
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid remote argument.');
  const encoded = Buffer.from(script).toString('base64');
  return [
    '-T', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', '-o', 'ConnectTimeout=10',
    '-o', 'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=2', '-o', 'ForwardAgent=no',
    ...(action === 'serve'
      ? ['-o', 'ExitOnForwardFailure=yes', '-L', `127.0.0.1:${value}:127.0.0.1:${value}`]
      : ['-o', 'ClearAllForwardings=yes']),
    '--', job.host,
    `python3 -c 'import base64;exec(base64.b64decode("${encoded}"))' ${action} ${job.key} ${value}`,
  ];
}
