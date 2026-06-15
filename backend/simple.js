import express from 'express'
const app = express()

app.use(express.json({ limit: '50mb' }))

app.post('/test', (req, res) => {
  console.log('✅ TEST ROUTE HIT!')
  console.log('Body:', req.body)
  res.json({ success: true, message: 'Working!' })
})

app.listen(5000, () => {
  console.log('🚀 Server running on http://localhost:5000')
  console.log('✅ POST /test route is ready')
})