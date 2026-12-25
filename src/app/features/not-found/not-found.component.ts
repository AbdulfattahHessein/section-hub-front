import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * What an unknown address shows instead of the dashboard. Landing on the home page without a
 * word hid a mistyped link; a page that says the address is wrong, and offers the way back, is
 * the honest answer.
 */
@Component({
  selector: 'app-not-found',

  imports: [RouterLink, TranslatePipe],
  templateUrl: './not-found.component.html',
})
export class NotFoundComponent {}
