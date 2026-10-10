import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { SearchClearDirective } from '../../../../shared/search-clear/search-clear.directive';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { YearCardsComponent } from '../../components/year-cards/year-cards.component';
import {
  YearFormModalComponent,
  YearFormValue,
} from '../../components/year-form-modal/year-form-modal.component';
import { YearTableComponent } from '../../components/year-table/year-table.component';
import { AcademicYear } from '../../models/academic.models';
import { AcademicYearsService } from '../../services/academic-years.service';

@Component({
  selector: 'app-years-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    SearchClearDirective,
    YearTableComponent,
    YearCardsComponent,
    YearFormModalComponent,
  ],
  templateUrl: './years-list.component.html',
})
export class YearsListComponent {
  private readonly api = inject(AcademicYearsService);
  private readonly academic = inject(AcademicContextService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<AcademicYear[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<AcademicYear | null>(null);
  readonly saving = signal(false);

  constructor() {
    effect(() => {
      this.search();
      untracked(() => this.load());
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(this.search() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: AcademicYear) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: YearFormValue) {
    if (this.saving()) return;
    const payload = {
      name: value.name.trim(),
      startDate: new Date(value.startDate).toISOString(),
      endDate: new Date(value.endDate).toISOString(),
    };
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
        this.academic.reload();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  setActive(row: AcademicYear) {
    this.api.setActive(row.id).subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }

  toggleArchive(row: AcademicYear) {
    const call = row.isArchived ? this.api.unarchive(row.id) : this.api.archive(row.id);
    call.subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }
}
