import { Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { RowActionsComponent } from '../../../../shared/row-actions/row-actions.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { TermType } from '../../../academic/models/academic.models';
import { Section } from '../../models/section.models';

@Component({
  selector: 'app-section-table',
  standalone: true,
  imports: [RouterLink, TranslatePipe, HasPermissionDirective, RowActionsComponent, DisableWhenArchivedDirective],
  templateUrl: './section-table.component.html',
})
export class SectionTableComponent {
  private readonly translate = inject(TranslateService);
  readonly sections = input.required<Section[]>();
  readonly openMenuId = input<string | null>(null);
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly menuToggled = output<string>();
  readonly edit = output<Section>();
  readonly staff = output<Section>();
  readonly delete = output<Section>();

  sectionTerm(row: Section): string {
    if (!row.termId) return '—';
    const term =
      row.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : row.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${row.academicYearName} — ${term}`;
  }

  dayKey(d: number): string {
    return (
      [
        'days.sunday',
        'days.monday',
        'days.tuesday',
        'days.wednesday',
        'days.thursday',
        'days.friday',
        'days.saturday',
      ][d] ?? ''
    );
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }

  confirmDelete(row: Section): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
