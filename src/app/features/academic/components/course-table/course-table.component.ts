import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { Course } from '../../models/academic.models';
import { CourseActionsMenuComponent } from '../course-actions-menu/course-actions-menu.component';

@Component({
  selector: 'app-course-table',

  imports: [TranslatePipe, TableModule, Tag, CourseActionsMenuComponent],
  templateUrl: './course-table.component.html',
})
export class CourseTableComponent {
  readonly courses = input.required<Course[]>();

  readonly edit = output<Course>();
  readonly delete = output<Course>();
}
