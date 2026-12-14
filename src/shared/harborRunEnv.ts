import type { RunRequest } from './runRequest';

export function harborRunEnv(request: RunRequest, base: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env = { ...base };
  env.OPENAI_API_KEY = request.apiKey || 'dummy';
  if (request.dockerPlatform) env.DOCKER_DEFAULT_PLATFORM = 'linux/amd64';
  else delete env.DOCKER_DEFAULT_PLATFORM;
  return env;
}
