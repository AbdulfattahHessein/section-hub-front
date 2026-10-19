import { Menu, MenuContent, MenuItem, MenuTrigger } from '@angular/aria/menu';
import { Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../core/auth/auth.store';
import type { AppPermission } from '../../core/auth/permissions';

/** One entry of a row menu. */
export interface RowAction {
  /** Reported through `picked`. */
  value: string;
  /** Translation key of the label. */
  labelKey: string;
  /** Draw the item in the error colour (destructive actions). */
  danger?: boolean;
  /** Hide the item unless the user holds this permission. */
  permission?: AppPermission;
  /** Item cannot be activated. */
  disabled?: boolean;
}

/**
 * Table row menu. `@angular/aria` owns the open state, keyboard handling and
 * focus return, so consumers only describe the actions of a row.
 */
@Component({
  selector: 'app-row-actions',

  imports: [TranslatePipe, Menu, MenuContent, MenuItem, MenuTrigger],
  templateUrl: './row-actions.component.html',
})
export class RowActionsComponent {
  private readonly auth = inject(AuthStore);

  readonly items = input.required<RowAction[]>();

  /** `value` of the item the user picked. */
  readonly picked = output<string>();

  /** Items this user may see; a menu with none of them hides its trigger. */
  protected readonly available = computed(() =>
    this.items().filter((item) => !item.permission || this.auth.has(item.permission)),
  );
}
