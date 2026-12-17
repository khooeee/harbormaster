import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatSummary, ChatTarget, SavedChat } from '../../shared/chat';

const CHAT_ID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

/** Each chat lives with the training whose model it uses. */
export class ChatStore {
  private readonly trainingDir: (id: string) => string;

  constructor(trainingDir: (id: string) => string) {
    this.trainingDir = trainingDir;
  }

  private dir(trainingId: string): string {
    return path.join(this.trainingDir(trainingId), 'chats');
  }

  private file(trainingId: string, id: string): string {
    if (!CHAT_ID.test(id)) throw new Error('Invalid chat id.');
    return path.join(this.dir(trainingId), `${id}.json`);
  }

  private async read(trainingId: string, id: string): Promise<SavedChat | null> {
    const file = this.file(trainingId, id);
    try {
      const chat: SavedChat = JSON.parse(await readFile(file, 'utf8'));
      if (chat.id !== id || chat.trainingId !== trainingId || !['trained', 'original'].includes(chat.variant)
        || typeof chat.title !== 'string' || typeof chat.updatedAt !== 'string' || !Array.isArray(chat.messages)
        || !chat.messages.every((message) => ['user', 'assistant'].includes(message.role) && typeof message.content === 'string')) {
        throw new Error('Invalid saved chat.');
      }
      return chat;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }

  async get(target: ChatTarget): Promise<SavedChat | null> {
    const chat = await this.read(target.trainingId, target.id);
    if (chat && chat.variant !== target.variant) throw new Error('This chat belongs to a different model.');
    return chat;
  }

  async list(trainingId: string): Promise<ChatSummary[]> {
    const files = await readdir(this.dir(trainingId)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    const summaries: ChatSummary[] = [];
    for (const file of files) {
      const id = path.basename(file, '.json');
      if (!file.endsWith('.json') || !CHAT_ID.test(id)) continue;
      // An unreadable chat should not hide the others.
      const chat = await this.read(trainingId, id).catch(() => null);
      if (chat) {
        const { variant, title, updatedAt } = chat;
        summaries.push({ trainingId, id, variant, title, updatedAt });
      }
    }
    return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async save(chat: SavedChat): Promise<void> {
    const file = this.file(chat.trainingId, chat.id);
    // Never recreate a deleted training. Replace the old transcript only after a complete write.
    await mkdir(this.dir(chat.trainingId)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') throw error;
    });
    const temp = `${file}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, JSON.stringify(chat, null, 2), { mode: 0o600 });
      await rename(temp, file);
    } catch (error) {
      await unlink(temp).catch(() => {});
      throw error;
    }
  }

  async rename(target: ChatTarget, title: string): Promise<void> {
    const chat = await this.get(target);
    if (!chat) throw new Error('This chat is no longer on disk.');
    if (!title.trim()) throw new Error('Enter a chat name.');
    await this.save({ ...chat, title: title.trim() });
  }

  async remove(target: ChatTarget): Promise<void> {
    await unlink(this.file(target.trainingId, target.id));
  }
}
