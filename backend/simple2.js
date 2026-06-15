import express from 'express'
const app = express()

app.use(express.json())

app.get('/', (req, res) => {
  res.json({ message: 'Root route working' })
})

app.post('/test', (req, res) => {
  console.log('Test route hit!')
  res.json({ success: true })
})

app.listen(5000, () => {
  console.log('Server on 5000')
  console.log('Test route: POST /test')
})