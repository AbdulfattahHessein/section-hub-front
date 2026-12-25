import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LookupService, OfferingOption } from '../../../../core/lookup/lookup.service';
import { GradeChangeRow } from '../../models/audit.models';
import { GradeAuditService } from '../../services/grade-audit.service';

/**
 * The history of grade writes: who changed which score, from what to what, and when. The rows
 * come from the persistence audit trail, so a change made through any screen shows up here.
 */
@Component({
  selector: 'app-grade-audit',
  imports: [FormsModule, TranslatePipe, DatePipe, ButtonDirective, Select, Skeleton],
  templateUrl: './grade-audit.component.html',
})
export class GradeAuditComponent {
  private readonly api = inject(GradeAuditService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);

  readonly pageSize = 25;

  readonly rows = signal<GradeChangeRow[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  /** Set when the API refuses the read, so the page says so instead of showing an empty table. */
  readonly forbidden = signal(false);

  /** The row a revert is being written for, and the reason typed so far. */
  readonly revertTarget = signal<GradeChangeRow | null>(null);
  readonly revertReason = signal('');
  readonly reverting = signal(false);
  readonly offerings = signal<OfferingOption[]>([]);

  readonly offeringId = signal<string | null>(null);
  readonly from = signal<string | null>(null);
  readonly to = signal<string | null>(null);

  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize)));

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} — ${o.courseTitle}` })),
  );

  constructor() {
    this.lookup
      .offerings({ termId: this.academic.termId() ?? undefined })
      .subscribe((items) => this.offerings.set(items));

    // Reload whenever a filter or the page changes. Reading the signals inside the effect is
    // what registers them; the request itself runs untracked so its writes do not loop back.
    effect(() => {
      const filter = {
        offeringId: this.offeringId(),
        from: this.from(),
        to: this.to(),
        page: this.page(),
      };
      untracked(() => this.load(filter));
    });
  }

  private load(filter: {
    offeringId: string | null;
    from: string | null;
    to: string | null;
    page: number;
  }) {
    this.loading.set(true);
    this.api
      .list({
        offeringId: filter.offeringId,
        from: filter.from ? new Date(filter.from).toISOString() : null,
        to: filter.to ? new Date(`${filter.to}T23:59:59`).toISOString() : null,
        page: filter.page,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (page) => {
          this.rows.set(page.rows);
          this.total.set(page.total);
          this.loading.set(false);
        },
        error: (err: { status?: number }) => {
          this.forbidden.set(err?.status === 403);
          this.rows.set([]);
          this.total.set(0);
          this.loading.set(false);
        },
      });
  }

  askRevert(row: GradeChangeRow) {
    this.revertTarget.set(row);
    this.revertReason.set('');
  }

  confirmRevert() {
    const target = this.revertTarget();
    const reason = this.revertReason().trim();
    if (!target || !reason || this.reverting()) return;

    this.reverting.set(true);
    this.api.revert(target.gradeRecordId, reason).subscribe({
      next: () => {
        this.reverting.set(false);
        this.revertTarget.set(null);
        this.page.set(1);
        this.load({
          offeringId: this.offeringId(),
          from: this.from(),
          to: this.to(),
          page: 1,
        });
      },
      error: () => {
        this.reverting.set(false);
        this.revertTarget.set(null);
      },
    });
  }

  setOffering(id: string | null) {
    this.page.set(1);
    this.offeringId.set(id);
  }

  setFrom(value: string | null) {
    this.page.set(1);
    this.from.set(value);
  }

  setTo(value: string | null) {
    this.page.set(1);
    this.to.set(value);
  }

  next() {
    if (this.page() < this.pages()) this.page.set(this.page() + 1);
  }

  previous() {
    if (this.page() > 1) this.page.set(this.page() - 1);
  }

}
