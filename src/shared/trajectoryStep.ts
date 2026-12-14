export interface TrajectoryStep {
  id: number;
  timestamp: string | null;
  source: string;
  message: string;
  reasoning: string | null;
  commands: { keystrokes: string; duration: number | null }[];
  observations: string[];
  metrics: {
    promptTokens: number | null;
    completionTokens: number | null;
    cachedTokens: number | null;
  } | null;
}
