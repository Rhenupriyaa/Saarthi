import type { Response } from 'express'
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers } from '../../middleware/authorize.js'
import { validateQuery } from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import { getActivitySubmissionReport } from './activityReport.service.js'
import { getAttendanceReport } from './attendanceReport.service.js'
import { getExternalDutyReport } from './externalDutyReport.service.js'
import {
  getFollowUpReport,
  getWelfareAlertReport,
} from './followUpReport.service.js'
import { getStudentReport } from './studentReport.service.js'
import { getReportSummary } from './summaryReport.service.js'
import { getTeacherReport } from './teacherReport.service.js'
import {
  activityReportQuerySchema,
  attendanceReportQuerySchema,
  externalDutyReportQuerySchema,
  followUpReportQuerySchema,
  reportSummaryQuerySchema,
  studentReportQuerySchema,
  teacherReportQuerySchema,
} from './report.schemas.js'
import type {
  ActivityReportQuery,
  AttendanceReportQuery,
  ExternalDutyReportQuery,
  FollowUpReportQuery,
  ReportSummaryQuery,
  StudentReportQuery,
  TeacherReportQuery,
} from './report.schemas.js'

export const reportsRouter = Router()

reportsRouter.use(authenticate)

function sendReport(res: Response, result: object) {
  const csv = (result as { csv?: { filename: string; content: string } }).csv
  if (csv) {
    res.status(200)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${csv.filename}"`)
    res.send(csv.content)
    return
  }
  res.status(200).json(result)
}

// Aggregate-only summary: safe for volunteers, contains no student/teacher PII.
reportsRouter.get(
  '/summary',
  validateQuery(reportSummaryQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ReportSummaryQuery
    const result = await getReportSummary(req.authUser!, query)
    res.status(200).json(result)
  }),
)

reportsRouter.get(
  '/',
  validateQuery(reportSummaryQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ReportSummaryQuery
    const result = await getReportSummary(req.authUser!, query)
    res.status(200).json(result)
  }),
)

reportsRouter.get(
  '/students',
  blockVolunteers,
  validateQuery(studentReportQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as StudentReportQuery
    const result = await getStudentReport(req.authUser!, query)
    sendReport(res, result)
  }),
)

reportsRouter.get(
  '/attendance',
  blockVolunteers,
  validateQuery(attendanceReportQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as AttendanceReportQuery
    const result = await getAttendanceReport(req.authUser!, query)
    sendReport(res, result)
  }),
)

reportsRouter.get(
  '/teachers',
  blockVolunteers,
  validateQuery(teacherReportQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as TeacherReportQuery
    const result = await getTeacherReport(req.authUser!, query)
    sendReport(res, result)
  }),
)

reportsRouter.get(
  '/external-duties',
  blockVolunteers,
  validateQuery(externalDutyReportQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ExternalDutyReportQuery
    const result = await getExternalDutyReport(req.authUser!, query)
    sendReport(res, result)
  }),
)

reportsRouter.get(
  '/activities',
  blockVolunteers,
  validateQuery(activityReportQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ActivityReportQuery
    const result = await getActivitySubmissionReport(req.authUser!, query)
    sendReport(res, result)
  }),
)

reportsRouter.get(
  '/follow-ups',
  blockVolunteers,
  validateQuery(followUpReportQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as FollowUpReportQuery
    const result = await getFollowUpReport(req.authUser!, query)
    sendReport(res, result)
  }),
)

reportsRouter.get(
  '/welfare-alerts',
  blockVolunteers,
  validateQuery(reportSummaryQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ReportSummaryQuery
    const result = await getWelfareAlertReport(req.authUser!, query)
    res.status(200).json(result)
  }),
)
