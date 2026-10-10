import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** Now / clear / search actions with the shared spacer alignment. */
@Component({
  selector: 'app-timetable-actions',
  imports: [TranslatePipe],
  templateUrl: './timetable-actions.component.html',
})
export class TimetableActionsComponent {
  readonly searchDisabled = input(false);
  readonly now = output<void>();
  readonly cleared = output<void>();
  readonly search = output<void>();
}
