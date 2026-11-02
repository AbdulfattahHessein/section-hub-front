import { Component, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Gradebook, GradebookRow } from '../../models/grading.models';
import { GradeCellSave } from '../gradebook-table/gradebook-table.component';

@Component({
  selector: 'app-gradebook-cards',

  imports: [
    Card,
    Avatar,
    TranslatePipe,
    ButtonDirective,
    InputText,
    Tag,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './gradebook-cards.component.html',
})
export class GradebookCardsComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly academic = inject(AcademicContextService);
  protected readonly P = AppPermissions;

  readonly book = input.required<Gradebook>();
  readonly savingCell = input<string | null>(null);

  readonly openTranscript = output<GradebookRow>();
  readonly cellSave = output<GradeCellSave>();
  readonly openBonus = output<GradebookRow>();

  cellKey(itemId: string, studentId: string) {
    return `${itemId}:${studentId}`;
  }
}
