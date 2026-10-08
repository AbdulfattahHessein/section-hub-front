import { Component, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { CourseCardsComponent } from '../../components/course-cards/course-cards.component';
import {
  CourseFormModalComponent,
  CourseFormValue,
} from '../../components/course-form-modal/course-form-modal.component';
import { CourseTableComponent } from '../../components/course-table/course-table.component';
import { Course } from '../../models/academic.models';
import { CoursesService } from '../../services/courses.service';

@Component({
  selector: 'app-courses-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    CourseTableComponent,
    CourseCardsComponent,
    CourseFormModalComponent,
  ],
  templateUrl: './courses-list.component.html',
})
export class CoursesListComponent {
  private readonly api = inject(CoursesService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Course[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Course | null>(null);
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
      error: (err) => {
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

  openEdit(row: Course): void {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: CourseFormValue): void {
    if (this.saving()) return;
    const payload = {
      code: value.code.trim(),
      title: value.title.trim(),
      department: value.department.trim(),
      academicLevel: Number(value.academicLevel),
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
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  delete(row: Course): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
    });
  }
}
