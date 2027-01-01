import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * The greeting every area's home opens with. It only prints what it is given: which area's home
 * it is on is the route's business, not this component's.
 */
@Component({
  selector: 'app-home-header',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './home-header.component.html',
})
export class HomeHeaderComponent {
  readonly name = input<string | undefined>(undefined);
  readonly email = input<string | undefined>(undefined);
  readonly roles = input<string[]>([]);
  readonly unreadCount = input(0);
  readonly notificationsRoute = input('/notifications');
}
