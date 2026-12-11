// Serves the fake over HTTP, for programs that cannot take a fetch function.
import { createServer } from 'node:http'
import { createFakePreviolet } from './index.js'

export async function startFakePreviolet(options = {}, { port = 0, host = '127.0.0.1' } = {}) {
  let fake
  const server = createServer(async (incoming, outgoing) => {
    try {
      const chunks = []
      for await (const chunk of incoming) chunks.push(chunk)
      const headers = new Headers()
      for (const [key, value] of Object.entries(incoming.headers)) {
        if (!['host', 'connection', 'content-length'].includes(key)) headers.set(key, String(value))
      }
      const body = chunks.length ? Buffer.concat(chunks).toString('utf8') : undefined
      const response = await fake.fetch(new URL(incoming.url, fake.baseUrl).href, {
        method: incoming.method, headers, body, redirect: 'manual',
      })
      outgoing.writeHead(response.status, Object.fromEntries(response.headers))
      outgoing.end(Buffer.from(await response.arrayBuffer()))
    } catch {
      // An injected network error: drop the connection.
      incoming.socket.destroy()
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, resolve)
  })
  const url = `http://${host}:${server.address().port}/v1`
  fake = createFakePreviolet({ ...options, baseUrl: url })

  return {
    fake,
    url,
    close: () => new Promise(resolve => {
      server.close(() => resolve())
      server.closeAllConnections?.()
    }),
  }
}
