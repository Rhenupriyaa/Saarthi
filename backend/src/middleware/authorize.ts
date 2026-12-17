import type { NextFunction, Request, Response } from 'express'
import type { AppRole } from '../types/auth.js'
import { AppError } from './errorHandler.js'

export function requireRoles(...roles: AppRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.authUser) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'))
      return
    }

    if (!roles.includes(req.authUser.role)) {
      next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'))
      return
    }

    next()
  }
}

export const requireTeacher = requireRoles('teacher')
export const requireVolunteer = requireRoles('volunteer')

/**
 * Volunteers must never access student-level information or teacher attendance.
 * Apply this guard to every student, student-attendance, and teacher-attendance route.
 */
export const blockVolunteers = requireTeacher

export function requireSchoolLead(req: Request, _res: Response, next: NextFunction) {
  if (!req.authUser) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'))
    return
  }

  if (req.authUser.role !== 'teacher' || !req.authUser.isAuthorisedSchoolLead) {
    next(new AppError('Authorised School Lead permission required', 403, 'FORBIDDEN'))
    return
  }

  next()
}
