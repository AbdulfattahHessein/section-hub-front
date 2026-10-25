import { SessionStatus } from '../models/sections.enums';
import type { TagSeverity } from './attendance-status';

/** Optimus tag severity for a session's status; unknown values stay neutral. */
export function sessionStatusSeverity(
  status: SessionStatus | number | null | undefined,
): TagSeverity {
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
