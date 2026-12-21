import { Component, ElementRef, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Gradebook, GradebookRow } from '../../models/grading.models';
import { nextCell } from '../../utils/cell-navigation';

export interface GradeCellSave {
  itemId: string;
  max: number;
  row: GradebookRow;
  rawValue: string;
}

@Component({
  selector: 'app-gradebook-table',

  imports: [
    TranslatePipe,
    ButtonDirective,
    InputText,
    TableModule,
    Tag,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './gradebook-table.component.html',
})
export class GradebookTableComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly academic = inject(AcademicContextService);
  protected readonly P = AppPermissions;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly book = input.required<Gradebook>();
  readonly savingCell = input<string | null>(null);

  readonly openTranscript = output<GradebookRow>();
  readonly cellSave = output<GradeCellSave>();
  readonly openBonus = output<GradebookRow>();

  cellKey(itemId: string, studentId: string) {
    return `${itemId}:${studentId}`;
  }

  /**
   * Excel-like movement: arrows walk the grid and Enter drops to the next
   * student in the same column (the SRS's keyboard-first grading). The grid is
   * RTL, so the direction is resolved by nextCell, not here.
   */
  onCellKeydown(event: KeyboardEvent, row: number, col: number) {
    const target = nextCell(
      event.key,
      { row, col },
      this.book().rows.length,
      this.book().items.length,
    );
    if (!target) return;

    const input = this.host.nativeElement.querySelector<HTMLInputElement>(
      `input[data-cell="${target.row}:${target.col}"]`,
    );
    if (!input) return;

    event.preventDefault();
    input.focus();
    input.select();
  }
}
