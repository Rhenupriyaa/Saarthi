import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { overviewRouter } from './modules/overview/overview.routes.js'
import { reportsRouter } from './modules/reports/report.routes.js'
import { settingsRouter } from './modules/settings/settings.routes.js'
import { studentsRouter } from './modules/students/students.routes.js'
import { welfareRouter } from './modules/students/welfare.routes.js'
import { activitiesRouter } from './modules/teachers/activities.routes.js'
import { externalDutiesRouter } from './modules/teachers/externalDuties.routes.js'
import { staffingRouter } from './modules/teachers/staffing.routes.js'
import { teacherAttendanceRouter } from './modules/teachers/teacherAttendance.routes.js'
import { teachersRouter } from './modules/teachers/teachers.routes.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  )
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'saarthi-backend',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api/auth', authRouter)
  app.use('/api/overview', overviewRouter)
  app.use('/api/reports', reportsRouter)
  app.use('/api/settings', settingsRouter)
  app.use('/api/students', studentsRouter)
  app.use('/api/welfare', welfareRouter)
  app.use('/api/teachers', teachersRouter)
  app.use('/api/teacher-attendance', teacherAttendanceRouter)
  app.use('/api/staffing', staffingRouter)
  app.use('/api/external-duties', externalDutiesRouter)
  app.use('/api/activities', activitiesRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
