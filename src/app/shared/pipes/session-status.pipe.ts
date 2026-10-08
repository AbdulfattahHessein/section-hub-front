import { Pipe } from '@angular/core';
import { SessionStatus } from '../../features/sections/models/section.models';

/**
 * Maps SessionStatus to its translation key.
 * Usage: {{ row.status | sessionStatus | translate }}
 */
@Pipe({ name: 'sessionStatus', standalone: true })
export class SessionStatusPipe {
  transform(value: SessionStatus | number | null | undefined): string {
    switch (value) {
      case SessionStatus.Scheduled:
        return 'sections.scheduled';
      case SessionStatus.Rescheduled:
        return 'sections.rescheduled';
      case SessionStatus.Cancelled:
        return 'sections.cancelled';
      case SessionStatus.Makeup:
        return 'sections.makeup';
      case SessionStatus.Completed:
        return 'sections.completed';
      default:
        return 'sections.scheduled';
    }
  }
}
