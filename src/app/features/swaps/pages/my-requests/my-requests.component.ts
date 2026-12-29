import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tag } from '@openng/optimus-ui/tag';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { WEEKDAY_KEYS } from '../../../../shared/pipes/weekday.pipe';
import {
  SwapOption,
  SwapRequestRow,
  SwapRequestStatus,
  SwapSectionOption,
} from '../../models/swap.models';
import { SwapsService } from '../../services/swaps.service';
import { requestStatusKey, requestStatusSeverity } from '../../utils/swap-status';

/**
 * The student's side of the exchange: ask to move from the section they are
 * enrolled in to a sibling section, then track or cancel the request.
 */
@Component({
  selector: 'app-my-requests',

  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Select,
    Skeleton,
    Tag,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    LocalizedDatePipe,
  ],
  templateUrl: './my-requests.component.html',
})
export class MyRequestsComponent {
  private readonly api = inject(SwapsService);
  private readonly translate = inject(TranslateService);
  readonly auth = inject(AuthStore);
  readonly P = AppPermissions;
  protected readonly Status = SwapRequestStatus;

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly requests = signal<SwapRequestRow[]>([]);
  readonly options = signal<SwapOption[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly confirmingId = signal<string | null>(null);
  readonly formOpen = signal(false);
  readonly fromSection = signal<string | null>(null);
  readonly toSection = signal<string | null>(null);

  readonly fromOptions = computed(() =>
    this.options().map((o) => ({
      value: o.sectionId,
      label: `${o.courseTitle} — ${o.sectionNumber}`,
    })),
  );

  readonly targetOptions = computed(() => {
    this.langChanged();
    const from = this.options().find((o) => o.sectionId === this.fromSection());
    return (from?.otherSections ?? []).map((s) => {
      const free = Math.max(0, s.maxCapacity - s.enrolled);
      return {
        value: s.sectionId,
        label: this.sectionLabel(s, free),
        disabled: free === 0,
      };
    });
  });

  /** A section with no room stays in the list, greyed out, so the reason is visible. */
  readonly hasFullTarget = computed(() => this.targetOptions().some((o) => o.disabled));

  /** "S2 · السبت 10:00–12:00 · معمل حاسب 1 · 8 مقاعد فاضية من 30" - what a student recognises. */
  private sectionLabel(s: SwapSectionOption, free: number): string {
    const parts = [s.sectionNumber];

    if (s.dayOfWeek !== null && s.dayOfWeek !== undefined && s.startTime) {
      const day = this.translate.instant(WEEKDAY_KEYS[s.dayOfWeek] ?? '');
      const time = `${s.startTime}–${s.endTime ?? ''}`;
      parts.push(`${day} ${time}`);
    }

    if (s.venueName) parts.push(s.venueName);
    parts.push(
      free === 0
        ? this.translate.instant('swaps.sectionFull')
        : this.translate.instant('swaps.seatsFree', { free, total: s.maxCapacity }),
    );

    return parts.join(' · ');
  }

  constructor() {
    this.load();
    this.api.options().subscribe({ next: (o) => this.options.set(o) });
  }

  load() {
    this.loading.set(true);
    this.api.myRequests().subscribe({
      next: (rows) => {
        this.requests.set(rows);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openForm() {
    this.formOpen.set(true);
    this.fromSection.set(null);
    this.toSection.set(null);
  }

  pickFrom(value: string | null) {
    this.fromSection.set(value);
    this.toSection.set(null);
  }

  submit() {
    const from = this.fromSection();
    const to = this.toSection();
    if (!from || !to || this.saving()) return;

    this.saving.set(true);
    this.api.create(from, to).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  /** Cancelling asks first: the row switches to a confirm pair instead of acting on one tap. */
  askCancel(id: string) {
    this.confirmingId.set(id);
  }

  dismissCancel() {
    this.confirmingId.set(null);
  }

  cancel(id: string) {
    this.api.cancel(id).subscribe({
      next: () => {
        this.confirmingId.set(null);
        this.load();
      },
    });
  }

  /**
   * Files the same two sections again from the stored row, so the student does not
   * rebuild the request. The API has no revive, so this is a fresh request row.
   */
  reopen(row: SwapRequestRow) {
    if (this.saving()) return;
    this.saving.set(true);
    this.api.create(row.fromSectionId, row.toSectionId).subscribe({
      next: () => {
        this.saving.set(false);
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  statusKey(status: SwapRequestStatus) {
    return requestStatusKey(status);
  }

  severity(status: SwapRequestStatus) {
    return requestStatusSeverity(status);
  }
}
