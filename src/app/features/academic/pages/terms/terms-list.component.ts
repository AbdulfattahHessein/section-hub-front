import { Component, effect, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { TermCardsComponent } from '../../components/term-cards/term-cards.component';
import {
  TermFormModalComponent,
  TermFormValue,
} from '../../components/term-form-modal/term-form-modal.component';
import { TermTableComponent } from '../../components/term-table/term-table.component';
import { Term } from '../../models/academic.models';
import { TermsService } from '../../services/terms.service';

@Component({
  selector: 'app-terms-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ViewSwitchComponent,
    TermTableComponent,
    TermCardsComponent,
    TermFormModalComponent,
  ],
  templateUrl: './terms-list.component.html',
})
export class TermsListComponent {
  private readonly api = inject(TermsService);
  readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Term[]>([]);
  readonly loading = signal(false);
  readonly showModal = signal(false);
  readonly editing = signal<Term | null>(null);
  readonly saving = signal(false);

  constructor() {
    // The list strictly follows the global year.
    effect(() => {
      this.academic.yearId();
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.api.list(this.academic.yearId() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Term): void {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: TermFormValue): void {
    if (this.saving()) return;
    const dates = {
      termType: value.termType,
      startDate: new Date(value.startDate).toISOString(),
      endDate: new Date(value.endDate).toISOString(),
    };
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, dates)
      : this.api.create({ ...dates, academicYearId: value.academicYearId });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
        this.academic.reload();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  setCurrent(row: Term): void {
    this.api.setCurrent(row.id).subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }

  delete(row: Term): void {
    this.api.delete(row.id).subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }
}
