import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SessionStatusPipe } from '../../../../../../shared/pipes/session-status.pipe';
import type { SessionStatus } from '../../../../../../shared/models/sections.enums';

/** Primary / actual-or-scheduled badges for a timetable row. */
@Component({
  selector: 'app-status-badges',
  imports: [TranslatePipe, SessionStatusPipe],
  templateUrl: './status-badges.component.html',
})
export class StatusBadgesComponent {
  readonly isPrimary = input(false);
  readonly isActual = input.required<boolean>();
  readonly sessionStatus = input<SessionStatus | null | undefined>(undefined);
}
