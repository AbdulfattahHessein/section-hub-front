import { Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Skeleton } from '@openng/optimus-ui/skeleton';

/**
 * The placeholder a screen shows while its data is on the way.
 *
 * Two jobs. It draws the same skeleton everywhere, so the shape of a slow page is the shape of
 * the page. And it says something after four seconds: grey bars on their own read as a broken
 * screen, not a working one, and a reader who has waited that long deserves a line that says so
 * and a button that tries again without a reload.
 */
@Component({
  selector: 'app-loading',
  imports: [TranslatePipe, ButtonDirective, Skeleton],
  template: `
    <div class="flex flex-col gap-2" [attr.aria-busy]="true">
      @for (row of slots(); track $index) {
        <p-skeleton [height]="height()" borderRadius="0.5rem" />
      }

      @if (slow()) {
        <div
          role="status"
          class="flex flex-wrap items-center justify-between gap-2 rounded-border bg-emphasis px-3 py-2 text-xs text-muted-color"
        >
          <span>{{ 'common.stillLoading' | translate }}</span>
          <button
            pButton
            type="button"
            size="small"
            [text]="true"
            icon="pi pi-refresh"
            [label]="'common.retry' | translate"
            (click)="retry.emit()"
          ></button>
        </div>
      }
    </div>
  `,
})
export class LoadingPanelComponent {
  /** How many bars to draw; matches the rows the real list will have. */
  readonly rows = input(3);
  readonly height = input('3.5rem');
  /** The screen's own reload, so the button retries the call and not the whole page. */
  readonly retry = output<void>();

  protected readonly slow = signal(false);
  protected readonly slots = () => Array.from({ length: Math.max(1, this.rows()) });

  private readonly destroy = inject(DestroyRef);

  constructor() {
    // Four seconds is the point where waiting stops feeling like loading.
    const timer = setTimeout(() => this.slow.set(true), 4000);
    this.destroy.onDestroy(() => clearTimeout(timer));
    // A new attempt hides the line again until it is slow too.
    effect(() => {
      this.rows();
      this.slow.set(false);
    });
  }
}
