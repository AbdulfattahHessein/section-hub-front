import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { Course } from '../../models/academic.models';
import { CourseActionsMenuComponent } from '../course-actions-menu/course-actions-menu.component';

@Component({
  selector: 'app-course-cards',

  imports: [Card, Avatar, TranslatePipe, Tag, CourseActionsMenuComponent],
  templateUrl: './course-cards.component.html',
})
export class CourseCardsComponent {
  readonly courses = input.required<Course[]>();

  readonly edit = output<Course>();
  readonly delete = output<Course>();
}
