import type { LossPoint } from './lossPoint';

export interface ParsedTrainingLog {
  /** The log without colors, and with each redrawn progress bar reduced to its last state. */
  text: string;
  /** Loss on the examples being trained on. */
  train: LossPoint[];
  /** Loss on the tasks held back. */
  heldBack: LossPoint[];
}

const COLOR = /\u001b\[[0-9;?]*[A-Za-z]/g;

/** Unsloth progress markers and the original MLX-LM log format. */
export function parseTrainingLog(raw: string): ParsedTrainingLog {
  const lines = raw.replace(COLOR, '').split('\n').map((line) => line.replace(/\r+$/, '').split('\r').pop() ?? '');
  const train: LossPoint[] = [];
  const heldBack: LossPoint[] = [];
  for (const line of lines) {
    const metric = /^Skipper (\d+) (train|val) (\d+\.\d+)$/.exec(line);
    if (metric) {
      const series = metric[2] === 'train' ? train : heldBack;
      series.push({ step: Number(metric[1]), loss: Number(metric[3]) });
    }
    const held = /^\s*(\d+)\s+val\s+(\d+\.\d+)/.exec(line);
    if (held) heldBack.push({ step: Number(held[1]), loss: Number(held[2]) });
    const trained = /^\s*(\d+)\s+(\d+\.\d+)\s+[▼▲]/.exec(line);
    if (trained) train.push({ step: Number(trained[1]), loss: Number(trained[2]) });
  }
  return { text: lines.join('\n'), train, heldBack };
}
