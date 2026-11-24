# Quickstart Validation Guide: Saarthi

**Feature**: `001-saarthi-platform` | **Date**: 2026-11-24

This guide defines runnable validation workflows to verify that the Saarthi frontend prototype satisfies all requirements of [spec.md](./spec.md).

---

## Prerequisites & Verification Commands

1. **Verify TypeScript compilation**:
   ```bash
   cmd /c "cd frontend && npm run build"
   ```
   *Expected outcome*: `tsc -b && vite build` completes with 0 errors and 0 warnings.

2. **Verify Code Linting**:
   ```bash
   cmd /c "cd frontend && npm run lint"
   ```
   *Expected outcome*: `oxlint` completes with zero errors.

---

## End-to-End Validation Scenarios

### Scenario 1: Irregular Attendance Alert Trigger
1. Switch role to **Teacher** via the top role selector.
2. Navigate to **Student Attendance**. Select Class 8-A.
3. Mark student "Aarav Sharma" as `Absent` for 3 consecutive days.
4. Navigate to **Overview Dashboard** and **Student Directory**.
5. *Verify*: Aarav Sharma displays an "Irregular Attendance" warning badge prompting follow-up.
6. *Verify*: Aarav Sharma remains in `enrolled` status (never automatically marked as dropped out).

### Scenario 2: Dropout Recording, Reason Update & Re-enrolment Cycle
1. Switch role to **Authorised School Lead**.
2. Navigate to Aarav Sharma's profile.
3. Click **Record Dropout**:
   - Date: Today
   - Reason: "Unknown"
   - Verification: "Reported"
4. *Verify*: Status changes to `dropped-out`. Timeline displays the dropout event.
5. Click **Update Reason**:
   - Change reason to "Financial difficulties"
   - Change verification to "Verified"
   - Note: "Verified following home visit by Ms. Sunita"
6. *Verify*: Timeline preserves both the initial reported status and the new verified status in the audit log.
7. Click **Re-enrol Student**:
   - Date: Select date after dropout date.
8. *Verify*: Status changes to `enrolled`. Both the initial dropout, reason audit, and re-enrolment events appear in chronological order.

### Scenario 3: Minimum Staffing Warning & Recorded Override
1. Switch role to **Authorised School Lead**.
2. Navigate to **Settings**. Ensure minimum on-site headcount is set to `5`.
3. Navigate to **Teacher Attendance**. Note that 7 teachers are present today.
4. Navigate to **External Duties** → Select a submitted activity ("Science Fair Workshop").
5. Select 3 teachers to participate (reducing on-site staff to 4, which is below the threshold of 5).
6. Click **Confirm Assignments**.
7. *Verify*: A Staffing Warning dialog appears indicating available staff (4) will fall below minimum (5).
8. Attempt to submit with empty reason → *Verify* button is disabled or validation prevents submission.
9. Enter override reason: "Classes combined for science period; supervised by sports teacher."
10. Confirm override.
11. *Verify*: Assignment is confirmed, and the override reason is logged on the activity card.

### Scenario 4: Volunteer Permission Boundary
1. Switch role to **Educational Volunteer**.
2. *Verify*: Student Directory and individual Student Attendance menus are hidden/inaccessible.
3. Navigate to **Overview Dashboard**.
4. *Verify*: Only high-level school aggregate statistics (total enrolled, attendance rate) are shown. Zero individual student names, IDs, or records are visible.
5. Navigate to **External Duties**.
6. Submit a new activity announcement ("Weekend Reading Circle").
7. *Verify*: Activity appears with status "Submitted". The volunteer has no button or ability to confirm teacher assignments.
