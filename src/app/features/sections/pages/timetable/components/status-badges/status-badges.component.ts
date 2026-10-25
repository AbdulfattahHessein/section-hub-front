import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Tag } from '@openng/optimus-ui/tag';
import { SessionStatusPipe } from '../../../../../../shared/pipes/session-status.pipe';
import { SessionStatus } from '../../../../../../shared/models/sections.enums';
import { sessionStatusSeverity } from '../../../../utils/session-status';

/** Primary / actual-or-scheduled badges for a timetable row. */
@Component({
  selector: 'app-status-badges',
  imports: [TranslatePipe, SessionStatusPipe, Tag],
  templateUrl: './status-badges.component.html',
})
export class StatusBadgesComponent {
  readonly isPrimary = input(false);
  readonly isActual = input.required<boolean>();
  readonly sessionStatus = input<SessionStatus | null | undefined>(undefined);

  protected readonly statusSeverity = computed(() =>
    sessionStatusSeverity(this.sessionStatus() ?? SessionStatus.Scheduled),
  );
}
