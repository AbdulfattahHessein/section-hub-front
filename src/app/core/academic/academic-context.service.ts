import { Service, computed, inject, signal } from '@angular/core';
import { switchMap, tap } from 'rxjs';
import { LookupService, TermOption, YearOption } from '../lookup/lookup.service';
import { TermWeek, buildTermWeeks } from '../../shared/utils/term-weeks';

/**
 * Global academic filter (year + term).
 * - The year defaults to the ACTIVE year on every load.
 * - Terms are always loaded scoped to the selected year
 *   (GET /api/lookup/terms?academicYearId=...).
 * - The term is the manual pick when still valid, else the year's
 *   current term, else its first term, else empty.
 * Pages read yearId()/termId() and reload when they change.
 */
@Service()
export class AcademicContextService {
  private readonly lookup = inject(LookupService);

  private readonly yearsSig = signal<YearOption[]>([]);
  private readonly termsSig = signal<TermOption[]>([]);
  private readonly yearIdSig = signal<string>('');
  private readonly termOverrideSig = signal<string>('');
  private loaded = false;

  readonly years = this.yearsSig.asReadonly();
  readonly yearId = this.yearIdSig.asReadonly();

  /** True when the selected year is archived: every page must render read-only. */
  readonly isCurrentYearArchived = computed(() => {
    const yid = this.yearIdSig();
    return this.yearsSig().find((y) => y.id === yid)?.isArchived ?? false;
  });

  /** Terms of the globally selected year (already year-scoped by the API). */
  readonly yearTerms = this.termsSig.asReadonly();

  /** Effective term: manual pick if still in year, else year current/first. */
  readonly termId = computed(() => {
    const inYear = this.yearTerms();
    const manual = this.termOverrideSig();
    if (manual && inYear.some((t) => t.id === manual)) return manual;
    return inYear.find((t) => t.isCurrent)?.id ?? inYear[0]?.id ?? '';
  });

  /** The term the whole app is looking at, with the dates its weeks come from. */
  readonly currentTerm = computed<TermOption | null>(
    () => this.yearTerms().find((t) => t.id === this.termId()) ?? null,
  );

  /** Today as yyyy-MM-dd in the reader's own calendar, for the term comparisons below. */
  private todayIso(): string {
    const d = new Date();
    return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
  }

  /**
   * True once the term's last day is behind us. The weekly slots do not meet again until the
   * next term, so a page showing them empty has a reason to give.
   */
  readonly termEnded = computed(() => {
    const end = this.currentTerm()?.endDate;
    if (!end) return false;
    return this.todayIso() > end.slice(0, 10);
  });

  /** The next term on the calendar, when the year has one after today. */
  readonly nextTerm = computed(() => {
    const today = this.todayIso();
    return (
      this.yearTerms()
        .filter((t) => !!t.startDate && t.startDate.slice(0, 10) > today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null
    );
  });

  /**
   * The term's weeks, generated from its start and end. Empty when the term has
   * no dates yet: pages must say so rather than accept a free-typed week number.
   */
  readonly termWeeks = computed<TermWeek[]>(() => {
    const term = this.currentTerm();
    return buildTermWeeks(term?.startDate, term?.endDate);
  });

  init() {
    if (this.loaded) return;
    this.loaded = true;
    this.reload();
  }

  /**
   * Re-fetch years + terms. Call after any year/term mutation
   * (create, setActive, archive, setCurrent...) so the sidebar dropdown,
   * the archived banner and all disabled buttons update without refresh.
   * The user's selection is kept when still valid, else falls back to active.
   */
  reload() {
    // Terms depend on the resolved year: years first, then that year's terms.
    // switchMap cancels a stale terms request if reload() re-fires.
    this.lookup
      .years()
      .pipe(
        tap((years) => {
          this.yearsSig.set(years);
          if (!years.some((y) => y.id === this.yearIdSig())) {
            const active = years.find((y) => y.isActive) ?? years[0];
            this.yearIdSig.set(active?.id ?? '');
            this.termOverrideSig.set('');
          }
        }),
        switchMap(() => this.lookup.terms(this.yearIdSig() || undefined)),
        tap((terms) => {
          this.termsSig.set(terms);
          // Drop a manual term pick that no longer exists.
          const manual = this.termOverrideSig();
          if (manual && !terms.some((t) => t.id === manual)) {
            this.termOverrideSig.set('');
          }
        }),
      )
      .subscribe();
  }

  setYear(id: string) {
    if (id === this.yearIdSig()) return;
    this.yearIdSig.set(id);
    this.termOverrideSig.set('');
    this.lookup.terms(id || undefined).subscribe({
      next: (terms) => this.termsSig.set(terms),
    });
  }

  setTerm(id: string) {
    // Accept only terms of the current year; anything else clears the override.
    const ok = !id || this.yearTerms().some((t) => t.id === id);
    this.termOverrideSig.set(ok ? id : '');
  }
}
