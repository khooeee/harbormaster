import { createServer, request, type Server } from 'node:http';

/**
 * Routes requests to the chosen local server or SSH tunnel. The MLX server downloads whatever
 * name it is asked for unless it is `default_model`, and saved runs should show the real name.
 */
export function startModelProxy(port: number, targetPort: number, apiKey = ''): Promise<Server> {
  const server = createServer((incoming, outgoing) => {
    const chunks: Buffer[] = [];
    incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
    incoming.on('end', () => {
      let body = Buffer.concat(chunks);
      if (body.length > 0) {
        try {
          body = Buffer.from(JSON.stringify({ ...JSON.parse(body.toString('utf8')), model: 'default_model' }));
        } catch {
          // Not JSON, so the model server can say what is wrong with it.
        }
      }
      const forwarded = request(
        {
          host: '127.0.0.1',
          port: targetPort,
          path: incoming.url,
          method: incoming.method,
          headers: { 'content-type': incoming.headers['content-type'] ?? 'application/json', 'content-length': body.length, ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) },
        },
        (response) => {
          outgoing.writeHead(response.statusCode ?? 502, response.headers);
          response.pipe(outgoing);
        },
      );
      forwarded.on('error', (error) => {
        if (!outgoing.headersSent) outgoing.writeHead(502, { 'content-type': 'application/json' });
        outgoing.end(JSON.stringify({ error: { message: `The model is not answering: ${error.message}` } }));
      });
      // A run that was stopped should not keep the model busy.
      outgoing.on('close', () => forwarded.destroy());
      forwarded.end(body);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}
