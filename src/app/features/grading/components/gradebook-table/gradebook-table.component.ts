import { Component, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Gradebook, GradebookRow } from '../../models/grading.models';

export interface GradeCellSave {
  itemId: string;
  max: number;
  row: GradebookRow;
  rawValue: string;
}

@Component({
  selector: 'app-gradebook-table',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective, DisableWhenArchivedDirective],
  templateUrl: './gradebook-table.component.html',
})
export class GradebookTableComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly academic = inject(AcademicContextService);
  protected readonly P = AppPermissions;

  readonly book = input.required<Gradebook>();
  readonly savingCell = input<string | null>(null);

  readonly openTranscript = output<GradebookRow>();
  readonly cellSave = output<GradeCellSave>();
  readonly openBonus = output<GradebookRow>();

  cellKey(itemId: string, studentId: string): string {
    return `${itemId}:${studentId}`;
  }
}
