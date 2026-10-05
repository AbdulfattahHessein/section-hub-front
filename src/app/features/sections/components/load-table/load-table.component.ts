import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TeachingLoadRow } from '../../models/section.models';

@Component({
  selector: 'app-load-table',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './load-table.component.html',
})
export class LoadTableComponent {
  readonly rows = input.required<TeachingLoadRow[]>();
}
