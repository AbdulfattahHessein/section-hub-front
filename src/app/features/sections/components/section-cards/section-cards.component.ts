import { Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { TermTypePipe } from '../../../../shared/pipes/term-type.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Section } from '../../models/section.models';

@Component({
  selector: 'app-section-cards',

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ShortTimePipe,
    TermTypePipe,
    WeekdayPipe,
  ],
  templateUrl: './section-cards.component.html',
})
export class SectionCardsComponent {
  readonly sections = input.required<Section[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<Section>();
  readonly staff = output<Section>();
  readonly delete = output<Section>();

  confirmDelete(row: Section): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
