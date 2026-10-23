import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';

export type TableViewMode = 'auto' | 'table' | 'cards';

/**
 * Page-level table/cards switch (two icons, active is highlighted, clicking it
 * again returns to auto). No service, no persistence.
 * Usage: <app-view-switch [(mode)]="view" />
 * with `readonly view = signal<'auto' | 'table' | 'cards'>('auto');`
 * and [attr.data-view]="view()" on the page section.
 */
@Component({
  selector: 'app-view-switch',
  imports: [FormsModule, TranslatePipe, SelectButton, Tooltip],
  template: `
    <p-selectbutton
      class="view-switch"
      [options]="options()"
      optionLabel="label"
      optionValue="value"
      [allowEmpty]="true"
      [ariaLabel]="'view.mode' | translate"
      [ngModel]="mode() === 'auto' ? null : mode()"
      (ngModelChange)="onChange($event)"
    >
      <ng-template #item let-item>
        <i
          [class]="item.icon"
          [pTooltip]="item.label"
          tooltipPosition="bottom"
          aria-hidden="true"
        ></i>
        <span class="sr-only">{{ item.label }}</span>
      </ng-template>
    </p-selectbutton>
  `,
})
export class ViewSwitchComponent {
  /** Tailwind's `sm` breakpoint, so the switch agrees with the CSS. */
  private static readonly MobileQuery = '(max-width: 639px)';

  readonly mode = model<TableViewMode>('auto');

  private readonly breakpoints = inject(BreakpointObserver);
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  protected readonly options = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as TableViewMode,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as TableViewMode,
        icon: 'pi pi-th-large',
      },
    ];
  });

  // The observer emits the current match immediately, so there is no flash of
  // the wrong view on first render, and every instance shares one media query
  // listener instead of registering its own.
  private readonly isMobile = toSignal(
    this.breakpoints.observe(ViewSwitchComponent.MobileQuery).pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** Effective view: forced mode, or table/cards by screen size in auto. */
  readonly effective = computed(() =>
    this.mode() === 'auto' ? (this.isMobile() ? 'cards' : 'table') : this.mode(),
  );

  protected onChange(value: TableViewMode | null) {
    this.mode.set(value ?? 'auto');
  }
}
