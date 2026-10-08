import { Component, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { AcademicYear } from '../../models/academic.models';
import { AcademicYearsService } from '../../services/academic-years.service';
import { YearTableComponent } from '../../components/year-table/year-table.component';
import { YearCardsComponent } from '../../components/year-cards/year-cards.component';
import {
  YearFormModalComponent,
  YearFormValue,
} from '../../components/year-form-modal/year-form-modal.component';

@Component({
  selector: 'app-years-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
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
    this.load();
  }

  load(): void {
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

  onSearch(value: string): void {
    this.search.set(value);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: AcademicYear): void {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: YearFormValue): void {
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

  setActive(row: AcademicYear): void {
    this.api.setActive(row.id).subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }

  toggleArchive(row: AcademicYear): void {
    const call = row.isArchived ? this.api.unarchive(row.id) : this.api.archive(row.id);
    call.subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }
}
