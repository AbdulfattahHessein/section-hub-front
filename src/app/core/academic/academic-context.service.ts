import { Service, computed, inject, signal } from '@angular/core';
import { switchMap, tap } from 'rxjs';
import { AuthStore } from '../auth/auth.store';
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
  private readonly auth = inject(AuthStore);

  /**
   * The pick is remembered in the browser, keyed by the signed-in user, so a term chosen on
   * السكاشن is still chosen on المحتوى الأسبوعي: the header and the page it opens read the same
   * context instead of each starting from the year's current term.
   */
  private static readonly YearKey = 'sectionhub.academic.yearId';
  private static readonly TermKey = 'sectionhub.academic.termId';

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
            // A remembered year wins over the active one, so a reload keeps the reader where
            // they were; a year that no longer exists falls back to the active year.
            const stored = this.read(AcademicContextService.YearKey);
            const remembered = stored ? years.find((y) => y.id === stored) : undefined;
            const active = years.find((y) => y.isActive) ?? years[0];
            this.yearIdSig.set(remembered?.id ?? active?.id ?? '');
            this.termOverrideSig.set('');
          }
        }),
        switchMap(() => this.lookup.terms(this.yearIdSig() || undefined)),
        tap((terms) => {
          this.termsSig.set(terms);
          // Drop a manual term pick that no longer exists, then fall back to the remembered one.
          const manual = this.termOverrideSig();
          if (manual && !terms.some((t) => t.id === manual)) {
            this.termOverrideSig.set('');
          }
          if (!this.termOverrideSig()) {
            const stored = this.read(AcademicContextService.TermKey);
            if (stored && terms.some((t) => t.id === stored)) {
              this.termOverrideSig.set(stored);
            }
          }
        }),
      )
      .subscribe();
  }

  setYear(id: string) {
    if (id === this.yearIdSig()) return;
    // The remembered term is kept: it belongs to one year, and a term id from another year is
    // dropped below when it is not in the new list.
    const remembered = this.read(AcademicContextService.TermKey);
    this.yearIdSig.set(id);
    this.termOverrideSig.set('');
    this.write(AcademicContextService.YearKey, id);
    this.lookup.terms(id || undefined).subscribe({
      next: (terms) => {
        this.termsSig.set(terms);
        if (remembered && terms.some((t) => t.id === remembered)) {
          this.termOverrideSig.set(remembered);
        } else {
          this.write(AcademicContextService.TermKey, '');
        }
      },
    });
  }

  setTerm(id: string) {
    // Accept only terms of the current year; anything else clears the override.
    const ok = !id || this.yearTerms().some((t) => t.id === id);
    const next = ok ? id : '';
    this.termOverrideSig.set(next);
    this.write(AcademicContextService.TermKey, next);
  }

  /** The stored pick, only for the person who stored it: one browser can hold two accounts. */
  private read(key: string): string | null {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { u?: string | null; id?: string };
      const me = this.auth.user()?.id ?? null;
      if (parsed.u && me && parsed.u !== me) return null;
      return parsed.id ?? null;
    } catch {
      return null;
    }
  }

  private write(key: string, id: string): void {
    try {
      if (id) localStorage.setItem(key, JSON.stringify({ u: this.auth.user()?.id ?? null, id }));
      else localStorage.removeItem(key);
    } catch {
      // A browser that refuses storage only loses the convenience.
    }
  }
}
