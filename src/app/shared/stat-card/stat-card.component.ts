import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export type StatTone =
  | 'neutral'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

/**
 * Single stat tile for the header of any table page: caption, big number and
 * an optional muted sub-line (share of total, breakdown, ...).
 *
 * Purely presentational unless `select` is wired together with `interactive`,
 * in which case the whole tile becomes a button — used to jump to the
 * matching filter, e.g. clicking "inactive" leaves only inactive rows.
 *
 * Usage:
 *   <app-stat-card labelKey="users.stats.active" [value]="stats.active"
 *                  tone="success" hintKey="users.stats.share"
 *                  [hintParams]="{ percent: '62%' }" />
 */
@Component({
  selector: 'app-stat-card',
  imports: [NgTemplateOutlet, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.css',
})
export class StatCardComponent {
  /** Translation key for the caption. */
  readonly labelKey = input.required<string>();

  /** Number rendered big. */
  readonly value = input.required<number>();

  /** Optional translation key for the muted sub-line. */
  readonly hintKey = input<string | undefined>(undefined);

  /** Interpolation params for `hintKey`. */
  readonly hintParams = input<Record<string, string | number>>({});

  /** Accent color of the number. */
  readonly tone = input<StatTone>('neutral');

  /** Turns the tile into a button that emits `select`. */
  readonly interactive = input(false);

  /** Marks the tile as the currently applied filter (visual feedback). */
  readonly active = input(false);

  readonly select = output<void>();

  /** Only render a button when it actually does something. */
  protected readonly asButton = computed(() => this.interactive());
}
