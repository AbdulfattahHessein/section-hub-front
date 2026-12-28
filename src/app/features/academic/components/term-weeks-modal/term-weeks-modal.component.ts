import { HttpClient } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Term, TermWeek, TermWeekType } from '../../models/academic.models';
import { TermsService } from '../../services/terms.service';
import { AR_LOCALE, localeFor } from '../../../../shared/utils/format-locale';

/**
 * The term's weeks, one row each, with the type that decides whether the week
 * counts toward the term's teaching weeks — the denominator every absence figure
 * is measured against. Weeks are never renumbered: a holiday stays a week.
 */
@Component({
  selector: 'app-term-weeks-modal',

  imports: [Dialog, ButtonDirective, FormsModule, Select, Tag, TranslatePipe, Skeleton],
  templateUrl: './term-weeks-modal.component.html',
})
export class TermWeeksModalComponent implements OnInit {
  private readonly api = inject(TermsService);
  private readonly translate = inject(TranslateService);
  private readonly http = inject(HttpClient);

  readonly term = input.required<Term>();
  readonly closed = output<void>();

  readonly weeks = signal<TermWeek[]>([]);
  readonly loading = signal(false);
  readonly savingWeek = signal<number | null>(null);

  readonly teachingWeeks = computed(() => this.weeks().filter((w) => w.isTeaching).length);

  /** Sessions of this term whose date falls outside it — they belong to no week here. */
  readonly outsideSessions = signal(0);

  /** The week today falls in, if the term is running right now. */
  readonly currentWeek = computed(() => {
    const now = new Date();
    return (
      this.weeks().find((w) => {
        const start = new Date(w.startDate);
        const end = new Date(w.endDate);
        end.setHours(23, 59, 59, 999);
        return now >= start && now <= end;
      }) ?? null
    );
  });

  /**
   * Where today sits relative to the term. A dialog that lists 13 weeks without
   * saying none of them is now leaves the reader guessing.
   */
  readonly todayPosition = computed<'inside' | 'before' | 'after'>(() => {
    if (this.currentWeek()) return 'inside';
    const weeks = this.weeks();
    if (!weeks.length) return 'inside';
    const now = new Date();
    return now < new Date(weeks[0].startDate) ? 'before' : 'after';
  });

  readonly typeOptions = computed(() => {
    this.translate.currentLang();
    return [
      TermWeekType.Teaching,
      TermWeekType.PracticalExam,
      TermWeekType.TheoryExam,
      TermWeekType.Holiday,
      TermWeekType.Review,
    ].map((value) => ({ value, label: this.translate.instant(this.labelKey(value)) }));
  });

  ngOnInit() {
    this.load();
    this.http
      .get<{ data: { outsideTerm?: boolean }[] }>('/api/sessions', {
        params: { termId: this.term().id },
      })
      .subscribe({
        next: (r) => this.outsideSessions.set((r.data ?? []).filter((s) => s.outsideTerm).length),
        error: () => this.outsideSessions.set(0),
      });
  }

  load() {
    this.loading.set(true);
    this.api.weeks(this.term().id).subscribe({
      next: (rows) => {
        this.weeks.set(rows);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  labelKey(type: TermWeekType) {
    switch (type) {
      case TermWeekType.PracticalExam:
        return 'academic.weekType.practicalExam';
      case TermWeekType.TheoryExam:
        return 'academic.weekType.theoryExam';
      case TermWeekType.Holiday:
        return 'academic.weekType.holiday';
      case TermWeekType.Review:
        return 'academic.weekType.review';
      default:
        return 'academic.weekType.teaching';
    }
  }

  setType(week: TermWeek, value: number | string) {
    const type = Number(value) as TermWeekType;
    if (type === week.type) return;
    this.savingWeek.set(week.weekNumber);
    this.api.setWeekType(this.term().id, week.weekNumber, type).subscribe({
      next: () => {
        this.savingWeek.set(null);
        this.load();
      },
      error: () => this.savingWeek.set(null),
    });
  }

  range(week: TermWeek) {
    const fmt = (iso: string) =>
      new Intl.DateTimeFormat(localeFor(this.translate.currentLang()), {
        day: 'numeric',
        month: 'numeric',
      }).format(new Date(iso));
    return `${fmt(week.startDate)} – ${fmt(week.endDate)}`;
  }
}
