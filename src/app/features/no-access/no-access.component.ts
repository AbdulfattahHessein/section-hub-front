import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * What a screen the account may not open shows instead of quietly sending them home.
 *
 * The guard's answer is unchanged: no permission, no page. What changed is that the person is
 * told so. A silent redirect to the dashboard reads as a broken link, and leaves them with no
 * idea whether the page is missing or their account is missing the right.
 */
@Component({
  selector: 'app-no-access',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './no-access.component.html',
})
export class NoAccessComponent {}
