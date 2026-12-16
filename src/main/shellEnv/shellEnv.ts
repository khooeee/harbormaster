import { fallbackEnv } from './fallbackEnv';
import { resolveShellEnv } from './resolveShellEnv';

/**
 * The environment a new terminal would have, which every `harbor` command starts from. Read once from
 * the user's shell, since Dock and desktop-launcher starts get a bare environment.
 */
class ShellEnv {
  private loading: Promise<NodeJS.ProcessEnv> | null = null;

  /** Starts the read on the first call; uses the fallback instead of rejecting. */
  get(): Promise<NodeJS.ProcessEnv> {
    this.loading ??= resolveShellEnv().catch((error: unknown) => {
      console.warn('[shell-env] Using fallback environment:', error instanceof Error ? error.message : String(error));
      return fallbackEnv();
    });
    return this.loading;
  }
}

export const shellEnv = new ShellEnv();
