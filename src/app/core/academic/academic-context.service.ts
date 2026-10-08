import { Service, computed, inject, signal } from '@angular/core';
import { LookupService, TermOption, YearOption } from '../lookup/lookup.service';

/**
 * Global academic filter (year + term).
 * - The year defaults to the ACTIVE year on every load.
 * - The term is always derived from the selected year (current term of that
 *   year, else its first term, else empty) unless the user picks one manually
 *   within the same year. Nothing stale is ever persisted.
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

  readonly yearTerms = computed(() => {
    const yid = this.yearIdSig();
    return this.termsSig().filter((t) => !yid || t.academicYearId === yid);
  });

  /** Effective term: manual pick if still in year, else year current/first. */
  readonly termId = computed(() => {
    const inYear = this.yearTerms();
    const manual = this.termOverrideSig();
    if (manual && inYear.some((t) => t.id === manual)) return manual;
    return inYear.find((t) => t.isCurrent)?.id ?? inYear[0]?.id ?? '';
  });

  init(): void {
    if (this.loaded) return;
    this.loaded = true;
    // Sequential: the year must resolve before terms are considered.
    this.lookup.years().subscribe({
      next: (years) => {
        this.yearsSig.set(years);
        const active = years.find((y) => y.isActive) ?? years[0];
        this.yearIdSig.set(active?.id ?? '');
        this.termOverrideSig.set('');
        this.lookup.terms().subscribe({ next: (terms) => this.termsSig.set(terms) });
      },
    });
  }

  setYear(id: string): void {
    this.yearIdSig.set(id);
    this.termOverrideSig.set('');
  }

  setTerm(id: string): void {
    // Accept only terms of the current year; anything else clears the override.
    const ok = !id || this.yearTerms().some((t) => t.id === id);
    this.termOverrideSig.set(ok ? id : '');
  }
}
