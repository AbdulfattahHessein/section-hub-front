import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Term } from '../../models/academic.models';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { TermsService } from '../../services/terms.service';
import { TermTableComponent } from '../../components/term-table/term-table.component';
import { TermCardsComponent } from '../../components/term-cards/term-cards.component';
import {
  TermFormModalComponent,
  TermFormValue,
} from '../../components/term-form-modal/term-form-modal.component';

@Component({
  selector: 'app-terms-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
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
  readonly error = signal<string | null>(null);
  readonly filterYearId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Term | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    // Global academic year is the default filter; local override sticks
    // until the global selection changes again.
    effect(() => {
      const y = this.academic.yearId();
      if (y !== this.filterYearId()) {
        this.filterYearId.set(y);
        this.load();
      }
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.filterYearId() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  onFilterYear(value: string): void {
    this.filterYearId.set(value);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Term): void {
    this.editing.set(row);
    this.formError.set(null);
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
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, dates)
      : this.api.create({ ...dates, academicYearId: value.academicYearId });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  setCurrent(row: Term): void {
    this.api.setCurrent(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  delete(row: Term): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
