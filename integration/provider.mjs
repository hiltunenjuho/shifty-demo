import { createServer } from 'node:http'

createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200).end('ok')
    return
  }
  if (request.method !== 'POST' || request.url !== '/chat/completions') {
    response.writeHead(404).end()
    return
  }
  let body = ''
  request.on('data', chunk => { body += chunk })
  request.on('end', () => {
    const payload = JSON.parse(body)
    const message = payload.messages[1].content
    if (message.includes('provider-quota')) {
      response.writeHead(429).end()
      return
    }
    if (message.includes('provider-invalid')) {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end('{}')
      return
    }
    const suggestion = {
      worker: 'worker-1', site: 'site-1',
      startsAt: '2039-01-03T08:00:00Z', endsAt: '2039-01-03T10:00:00Z', reason: 'Matching skills',
    }
    const suggestions = message.includes('provider-overlap') ? [suggestion, suggestion] : [suggestion]
    response.writeHead(200, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply: 'Suggested plan', suggestions }) } }] }))
  })
}).listen(5100, '127.0.0.1')
