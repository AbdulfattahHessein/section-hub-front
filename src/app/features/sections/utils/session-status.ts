import { SessionStatus } from '../../../shared/models/sections.enums';

export type TagSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

/** Optimus tag severity for a session status. */
export function sessionStatusSeverity(status: SessionStatus | number): TagSeverity {
  switch (status) {
    case SessionStatus.Scheduled:
      return 'info';
    case SessionStatus.Rescheduled:
      return 'warn';
    case SessionStatus.Cancelled:
      return 'danger';
    case SessionStatus.Makeup:
      return 'warn';
    case SessionStatus.Completed:
      return 'success';
    default:
      return 'secondary';
  }
}
