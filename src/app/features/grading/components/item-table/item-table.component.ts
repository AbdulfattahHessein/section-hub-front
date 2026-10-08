import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { AssessmentCategory, AssessmentItem } from '../../models/grading.models';

@Component({
  selector: 'app-item-table',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective, DisableWhenArchivedDirective],
  templateUrl: './item-table.component.html',
})
export class ItemTableComponent {
  readonly items = input.required<AssessmentItem[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<AssessmentItem>();
  readonly delete = output<AssessmentItem>();

  categoryKey(c: AssessmentCategory): string {
    switch (c) {
      case AssessmentCategory.Quiz:
        return 'grading.quiz';
      case AssessmentCategory.LabTask:
        return 'grading.labTask';
      case AssessmentCategory.Project:
        return 'grading.project';
      case AssessmentCategory.Oral:
        return 'grading.oral';
    }
  }

  confirmDelete(row: AssessmentItem): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
