import http from 'http'

const server = http.createServer((req, res) => {
  console.log('📢', req.method, req.url)
  
  if (req.method === 'POST' && req.url === '/test') {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      console.log('Body received:', body)
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ success: true, message: 'Working!' }))
    })
  } else {
    res.writeHead(404)
    res.end('Not found')
  }
})

server.listen(5000, () => {
  console.log('🚀 Native server on http://localhost:5000')
  console.log('✅ POST /test is ready')
})