import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * One line for a term with nothing in it.
 *
 * The same sentence on every term-scoped page, so a reader who switches to a term the
 * administration has not filled yet gets one answer instead of a different empty state per page.
 */
@Component({
  selector: 'app-term-empty',
  imports: [TranslatePipe],
  template: `
    <div class="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span
        class="grid size-12 place-items-center rounded-full text-xl text-muted-color"
        aria-hidden="true"
      >
        <i class="pi pi-inbox"></i>
      </span>
      <p class="m-0 text-sm font-semibold text-color">
        {{ 'academic.termEmptyHint' | translate }}
      </p>
    </div>
  `,
})
export class TermEmptyComponent {}
