import { Component, DestroyRef, computed, inject, model, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export type TableViewMode = 'auto' | 'table' | 'cards';

/**
 * Page-level table/cards switch (two icons, active is highlighted,
 * clicking it again returns to auto). No service, no persistence.
 * Usage: <app-view-switch [(mode)]="view" />
 * with `readonly view = signal<'auto' | 'table' | 'cards'>('auto');`
 * and [attr.data-view]="view()" on the page section.
 */
@Component({
  selector: 'app-view-switch',

  imports: [TranslatePipe],
  template: `
    <div class="flex items-center gap-1">
      <button
        type="button"
        (click)="mode.set(mode() === 'table' ? 'auto' : 'table')"
        class="btn btn-sm"
        [class.btn-primary]="effective() === 'table'"
        [class.btn-ghost]="effective() !== 'table'"
        [attr.aria-label]="'view.table' | translate"
        [attr.title]="'view.table' | translate"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M3 14.5h18M9 4v16" />
        </svg>
      </button>
      <button
        type="button"
        (click)="mode.set(mode() === 'cards' ? 'auto' : 'cards')"
        class="btn btn-sm"
        [class.btn-primary]="effective() === 'cards'"
        [class.btn-ghost]="effective() !== 'cards'"
        [attr.aria-label]="'view.cards' | translate"
        [attr.title]="'view.cards' | translate"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="3" y="7" width="13" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
        </svg>
      </button>
    </div>
  `,
})
export class ViewSwitchComponent {
  readonly mode = model<TableViewMode>('auto');

  private readonly isMobile = signal(
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches,
  );

  /** Effective view: forced mode, or table/cards by screen size in auto. */
  readonly effective = computed(() =>
    this.mode() === 'auto' ? (this.isMobile() ? 'cards' : 'table') : this.mode(),
  );

  constructor() {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => this.isMobile.set(e.matches);
    mq.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', onChange));
  }
}
