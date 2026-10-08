import { Pipe } from '@angular/core';
import { SessionStatus } from '../../features/sections/models/section.models';

/**
 * Maps SessionStatus to badge classes.
 * Usage: [class]="row.status | sessionStatusBadgeClass"
 */
@Pipe({ name: 'sessionStatusBadgeClass', standalone: true })
export class SessionStatusBadgeClassPipe {
  transform(value: SessionStatus | number | null | undefined): string {
    switch (value) {
      case SessionStatus.Scheduled:
        return 'badge-soft badge-primary';
      case SessionStatus.Rescheduled:
        return 'badge-soft badge-warning';
      case SessionStatus.Cancelled:
        return 'badge-soft badge-error';
      case SessionStatus.Makeup:
        return 'badge-soft badge-warning';
      case SessionStatus.Completed:
        return 'badge-soft badge-success';
      default:
        return 'badge-soft badge-neutral';
    }
  }
}
