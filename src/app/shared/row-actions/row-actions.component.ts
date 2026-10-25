import { Menu, MenuContent, MenuItem, MenuTrigger } from '@angular/aria/menu';
import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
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

/** Panel geometry — kept in step with the template (w-52, p-2, text-sm rows, gap-0.5). */
const PANEL_WIDTH = 208;
const PANEL_PADDING = 16;
const ITEM_HEIGHT = 36;
const GAP = 4;
const VIEWPORT_MARGIN = 8;

/**
 * Table row menu. `@angular/aria` owns the open state, keyboard handling and
 * focus return, so consumers only describe the actions of a row.
 */
@Component({
  selector: 'app-row-actions',

  imports: [TranslatePipe, ButtonDirective, Menu, MenuContent, MenuItem, MenuTrigger],
  templateUrl: './row-actions.component.html',
})
export class RowActionsComponent {
  private readonly auth = inject(AuthStore);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly items = input.required<RowAction[]>();

  /** `value` of the item the user picked. */
  readonly picked = output<string>();

  /** Items this user may see; a menu with none of them hides its trigger. */
  protected readonly available = computed(() =>
    this.items().filter((item) => !item.permission || this.auth.has(item.permission)),
  );

  private readonly menu = viewChild(Menu);
  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');

  /** Viewport position while open — null when the panel is closed. */
  protected readonly panel = signal<{ top: number; left: number } | null>(null);

  constructor() {
    effect(() => {
      if (!this.menu()?.visible()) {
        this.panel.set(null);
        return;
      }

      this.panel.set(this.placePanel());
    });

    // A fixed panel does not travel with its row, so any scroll dismisses it.
    const closeOnViewportChange = () => {
      if (this.menu()?.visible()) {
        this.menu()?.close();
      }
    };
    this.document.addEventListener('scroll', closeOnViewportChange, true);
    window.addEventListener('resize', closeOnViewportChange);
    this.destroyRef.onDestroy(() => {
      this.document.removeEventListener('scroll', closeOnViewportChange, true);
      window.removeEventListener('resize', closeOnViewportChange);
    });
  }

  /**
   * The panel used to be absolute inside the table, which turned the card into a
   * scroll container and cut the last rows' menus off. Fixed coordinates take it
   * out of that box: under the trigger, flipped above it when there is no room.
   */
  private placePanel(): { top: number; left: number } {
    const triggerEl = this.trigger()?.nativeElement;
    if (!triggerEl) {
      return { top: 0, left: 0 };
    }

    const rect = triggerEl.getBoundingClientRect();
    const rtl = getComputedStyle(triggerEl).direction === 'rtl';
    const height = this.available().length * ITEM_HEIGHT + PANEL_PADDING;

    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(
        rtl ? rect.left : rect.right - PANEL_WIDTH,
        window.innerWidth - PANEL_WIDTH - VIEWPORT_MARGIN,
      ),
    );

    const below = rect.bottom + GAP;
    const top =
      below + height > window.innerHeight - VIEWPORT_MARGIN
        ? Math.max(VIEWPORT_MARGIN, rect.top - height - GAP)
        : below;

    return { top, left };
  }
}
