import { Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { AssessmentItem } from '../../models/grading.models';
import { AssessmentCategory } from '../../../../shared/models/grading.enums';

@Component({
  selector: 'app-item-table',

  imports: [
    RouterLink,
    TranslatePipe,
    ButtonDirective,
    TableModule,
    Tag,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './item-table.component.html',
})
export class ItemTableComponent {
  readonly items = input.required<AssessmentItem[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<AssessmentItem>();
  readonly delete = output<AssessmentItem>();

  categoryKey(c: AssessmentCategory) {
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

  confirmDelete(row: AssessmentItem) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
