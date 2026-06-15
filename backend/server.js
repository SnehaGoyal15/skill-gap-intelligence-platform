import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })

const { default: connectDB } = await import('./src/config/db.js')
const { seedDefaultRolesIfNeeded } = await import('./src/controllers/roleController.js')
const { default: app } = await import('./src/app.js')

const PORT = process.env.PORT || 5000

async function startServer() {
  await connectDB()
  await seedDefaultRolesIfNeeded()

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start server:', error)
  process.exit(1)
})
