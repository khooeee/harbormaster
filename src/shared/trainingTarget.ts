/** A remote target uses the user's existing OpenSSH config and agent. */
export interface RemoteJob {
  host: string;
  key: string;
}

export type Device = 'mac' | 'cuda';
export interface LocalDevice {
  device: Device | null;
  problem: string | null;
}

export function validHost(host: unknown): host is string {
  return typeof host === 'string' && host.length <= 255 && /^(?:[\w][\w.-]*@)?[\w][\w.-]*$/.test(host);
}

export function trainingModels(device: Device): string[] {
  return ['4B', '1.7B', '8B'].map((size) =>
    device === 'mac' ? `mlx-community/Qwen3-${size}-4bit` : `Qwen/Qwen3-${size}`);
}
