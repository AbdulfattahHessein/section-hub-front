/**
 * Mirrors Domain/Modules/Attendance AttendanceStatus.
 *
 * Lives here because both the attendance screens and the student profile record a
 * status, and because the shared attendance pipes translate it for display. One
 * definition, so the two screens cannot drift apart on what a status means.
 */
export enum AttendanceStatus {
  Present = 1,
  Absent = 2,
  Late = 3,
  Excused = 4,
}
