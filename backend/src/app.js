import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import profileRoutes from './routes/profileRoutes.js'
import studentProfileRoutes from './routes/studentProfileRoutes.js'
import gapAnalysisRoutes from './routes/gapAnalysisRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import roleRoutes from './routes/roleRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import roadmapRoutes from './routes/roadmapRoutes.js'
import skillRoutes from './routes/skillRoutes.js'
import reportsRoutes from './routes/reportsRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import aiRoutes from './routes/aiRoutes.js'
import { extractResume } from './controllers/aiController.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'

const app = express()

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
)
app.use(express.json({ limit: '80mb' }))
app.use(express.urlencoded({ limit: '80mb', extended: true }))

app.get('/health', (_req, res) => {
  const mongoStatus =
    mongoose.connection.readyState === 1
      ? 'connected'
      : mongoose.connection.readyState === 2
        ? 'connecting'
        : mongoose.connection.readyState === 3
          ? 'disconnecting'
          : 'disconnected'

  res.json({
    success: true,
    status: 'OK',
    mongo: mongoStatus,
  })
})

app.get('/api/v1/test', (_req, res) => {
  res.json({
    success: true,
    message: 'Backend is working',
  })
})

app.post('/api/v1/ai/extract-resume', extractResume)
app.post('/api/ai/extract-resume', extractResume)

app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/users', userRoutes)
app.use('/api/v1/profile', profileRoutes)
app.use('/api/v1/student-profile', studentProfileRoutes)
app.use('/api/v1/skills', skillRoutes)
app.use('/api/v1/roles', roleRoutes)
app.use('/api/v1/gap-analysis', gapAnalysisRoutes)
app.use('/api/v1/dashboard', dashboardRoutes)
app.use('/api/v1/admin', adminRoutes)
app.use('/api/v1/reports', reportsRoutes)
app.use('/api/v1/notifications', notificationRoutes)
app.use('/api/v1/roadmap', roadmapRoutes)
app.use('/api/v1/upload', uploadRoutes)
app.use('/api/v1/ai', aiRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
