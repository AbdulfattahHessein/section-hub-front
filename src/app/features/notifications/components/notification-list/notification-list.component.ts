import { Component, input, output } from '@angular/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { NotificationItem } from '../../models/notification.models';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [LocalizedDatePipe],
  templateUrl: './notification-list.component.html',
})
export class NotificationListComponent {
  readonly items = input.required<NotificationItem[]>();

  readonly read = output<NotificationItem>();
}
