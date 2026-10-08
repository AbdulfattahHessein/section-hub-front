import { Component, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Term, TermType } from '../../models/academic.models';

@Component({
  selector: 'app-term-table',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe, HasPermissionDirective],
  templateUrl: './term-table.component.html',
})
export class TermTableComponent {
  private readonly academic = inject(AcademicContextService);
  readonly terms = input.required<Term[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<Term>();
  readonly setCurrent = output<Term>();
  readonly delete = output<Term>();

  /** Row-aware: the terms page can list years other than the sidebar selection. */
  isArchived(row: Term): boolean {
    return (
      this.academic.years().find((y) => y.id === row.academicYearId)?.isArchived ?? false
    );
  }

  termTypeKey(t: TermType): string {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }

  confirmDelete(row: Term): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
