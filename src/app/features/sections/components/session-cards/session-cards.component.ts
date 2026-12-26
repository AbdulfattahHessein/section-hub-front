import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { Session } from '../../models/section.models';
import { sessionStatusSeverity } from '../../utils/session-status';
import { sessionStateKey, sessionStateSeverity } from '../../../../shared/utils/session-state';
import { SessionActionsMenuComponent } from '../session-actions-menu/session-actions-menu.component';

@Component({
  selector: 'app-session-cards',

  imports: [
    Card,
    Avatar,
    RouterLink,
    TranslatePipe,
    ButtonDirective,
    Tag,
    HasPermissionDirective,
    LocalizedDatePipe,
    SessionStatusPipe,
    ShortTimePipe,
    SessionActionsMenuComponent,
  ],
  templateUrl: './session-cards.component.html',
})
export class SessionCardsComponent {
  readonly sessions = input.required<Session[]>();
  /** The whole filtered list — a page slice alone cannot resolve makeup links. */
  readonly allSessions = input.required<Session[]>();

  protected readonly P = AppPermissions;

  readonly reschedule = output<Session>();
  readonly substitute = output<Session>();
  readonly makeup = output<Session>();
  readonly delete = output<Session>();

  /** Sessions that may host a makeup: not a makeup themselves, and not already compensated. */
  private readonly compensable = computed(() => {
    const all = this.allSessions();
    const linked = new Set(all.map((s) => s.makeupForSessionId).filter((id): id is string => !!id));
    return new Set(all.filter((s) => !s.makeupForSessionId && !linked.has(s.id)).map((s) => s.id));
  });

  protected canMakeup(row: Session) {
    return this.compensable().has(row.id);
  }

  /** The week of the session this makeup stands in for, read from the same list. */
  protected originalWeek(row: Session): number | null {
    if (!row.makeupForSessionId) return null;
    return this.allSessions().find((s) => s.id === row.makeupForSessionId)?.weekNumber ?? null;
  }

  protected readonly stateKey = sessionStateKey;
  protected readonly stateSeverity = sessionStateSeverity;

  protected statusSeverity(status: SessionStatus | number) {
    return sessionStatusSeverity(status);
  }
}
