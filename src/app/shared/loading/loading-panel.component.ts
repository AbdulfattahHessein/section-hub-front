import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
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
    <div
      [class]="columns() > 1 ? 'grid grid-cols-2 gap-2 sm:grid-cols-4' : 'flex flex-col gap-2'"
      [attr.aria-busy]="true"
    >
      @for (row of slots(); track $index) {
        <p-skeleton [height]="height()" borderRadius="0.5rem" />
      }

      @if (slow()) {
        <div
          role="status"
          class="flex flex-wrap items-center justify-between gap-2 rounded-border bg-emphasis px-3 py-2 text-xs text-muted-color"
          [class.col-span-full]="columns() > 1"
        >
          <span>{{ 'common.stillLoading' | translate }}</span>
          <button
            pButton
            type="button"
            size="small"
            [text]="true"
            icon="pi pi-refresh"
            [label]="'common.retry' | translate"
            (click)="onRetry()"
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
  /** 0 or 1 draws a stack; 4 draws a stat row of four boxes across. */
  readonly columns = input(0);
  /** The screen's own reload, so the button retries the call and not the whole page. */
  readonly retry = output<void>();

  protected readonly slow = signal(false);
  protected readonly slots = () => Array.from({ length: Math.max(1, this.rows()) });

  private readonly destroy = inject(DestroyRef);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Four seconds is the point where waiting stops feeling like loading.
    this.arm();
    this.destroy.onDestroy(() => clearTimeout(this.timer));
  }

  /** A retry starts the wait again: the line goes away until this attempt is slow too. */
  protected onRetry(): void {
    this.arm();
    this.retry.emit();
  }

  private arm(): void {
    clearTimeout(this.timer);
    this.slow.set(false);
    this.timer = setTimeout(() => this.slow.set(true), 4000);
  }
}
