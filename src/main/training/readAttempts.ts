import path from 'node:path';
import type { ChatMessage } from '../../shared/chatMessage';
import { trainingExamples, type LoggedReply, type TrainingExample } from '../../shared/trainingExamples';
import type { HarborTrialResult } from '../harbor/jobJson';
import { readJsonFile } from '../harbor/jsonFile';
import { summarizeTrialDir } from '../harbor/summarizeTrial';
import { trialDirsInJob } from '../harbor/trialDirsInJob';
import { list, num, record, text } from '../harbor/unknown';

/** A passing attempt at a task, with its examples or why it has none. */
export type TrainingAttempt = { task: string } & ({ examples: TrainingExample[] } | { problem: string });

const MAX_FILE_CHARS = 64_000_000;

function chatMessages(value: unknown): ChatMessage[] | null {
  const messages = list(value).map((item) => {
    const message = record(item);
    return typeof message?.role === 'string' && typeof message.content === 'string'
      ? { role: message.role, content: message.content }
      : null;
  });
  return messages.length > 0 && messages.every((message) => message != null) ? messages : null;
}

function loggedReplies(trajectory: unknown): LoggedReply[] {
  return list(record(trajectory)?.steps).flatMap((item) => {
    const step = record(item);
    if (step?.source !== 'agent') return [];
    const metrics = record(step.metrics);
    const prompt = num(metrics?.prompt_tokens);
    const completion = num(metrics?.completion_tokens);
    return [{ reasoning: text(step.reasoning_content), tokens: prompt != null && completion != null ? prompt + completion : null }];
  });
}

async function readAttempt(trialPath: string): Promise<TrainingAttempt | null> {
  const summary = await summarizeTrialDir(trialPath);
  if (summary.status !== 'passed') return null;
  const [result, trajectory] = await Promise.all([
    readJsonFile<HarborTrialResult>(path.join(trialPath, 'result.json'), MAX_FILE_CHARS),
    readJsonFile<unknown>(path.join(trialPath, 'agent', 'trajectory.json'), MAX_FILE_CHARS),
  ]);
  const task = `${text(result?.source) ?? ''}/${summary.taskName}`;
  const metadata = result?.agent_result?.metadata;
  const messages = chatMessages(metadata?.all_messages);
  if (!messages) return { task, problem: 'Exact replies were not saved' };
  if ((num(metadata?.summarization_count) ?? 0) > 0) return { task, problem: 'Conversation was too long to keep whole' };
  const examples = trainingExamples(messages, loggedReplies(trajectory));
  return examples ? { task, examples } : { task, problem: 'Saved replies do not match the log' };
}

/** Every passing attempt of a saved run. */
export async function readAttempts(jobPath: string): Promise<TrainingAttempt[]> {
  const attempts: TrainingAttempt[] = [];
  // One at a time, since long conversations make these files large.
  for (const trialPath of await trialDirsInJob(jobPath)) {
    const attempt = await readAttempt(trialPath);
    if (attempt) attempts.push(attempt);
  }
  return attempts;
}
