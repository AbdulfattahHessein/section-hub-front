import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Course } from '../../models/academic.models';

@Component({
  selector: 'app-course-cards',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective],
  templateUrl: './course-cards.component.html',
})
export class CourseCardsComponent {
  readonly courses = input.required<Course[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<Course>();
  readonly delete = output<Course>();

  confirmDelete(row: Course): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
