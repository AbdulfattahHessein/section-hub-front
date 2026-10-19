/**
 * Mirrors Domain/Modules/Sections SessionStatus (4 is skipped: it belonged to a
 * removed holiday status).
 *
 * Lives here, not under features/sections, because it is read from outside that
 * feature: the app shell's dashboards and the shared session-status pipes map it
 * for display. A shared pipe importing a feature would point the dependency the
 * wrong way — features depend on shared, never the reverse.
 */
export enum SessionStatus {
  Scheduled = 1,
  Rescheduled = 2,
  Cancelled = 3,
  Makeup = 5,
  Completed = 6,
}
