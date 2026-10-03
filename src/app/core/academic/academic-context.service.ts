import { Injectable, computed, inject, signal } from '@angular/core';
import { LookupService, TermOption, YearOption } from '../lookup/lookup.service';

const YEAR_KEY = 'sectionhub.academicYearId';
const TERM_KEY = 'sectionhub.termId';

function stored(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

/**
 * Global academic filter (year + term). Initialized to the active year and
 * current term; persisted in localStorage. Pages initialize their local
 * filters from here and resync when it changes.
 */
@Injectable({ providedIn: 'root' })
export class AcademicContextService {
  private readonly lookup = inject(LookupService);

  private readonly yearsSig = signal<YearOption[]>([]);
  private readonly termsSig = signal<TermOption[]>([]);
  private readonly yearIdSig = signal<string>(stored(YEAR_KEY));
  private readonly termIdSig = signal<string>(stored(TERM_KEY));
  private loaded = false;

  readonly years = this.yearsSig.asReadonly();
  readonly yearId = this.yearIdSig.asReadonly();
  readonly termId = this.termIdSig.asReadonly();

  readonly yearTerms = computed(() => {
    const yid = this.yearIdSig();
    return this.termsSig().filter((t) => !yid || t.academicYearId === yid);
  });

  init(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.lookup.years().subscribe({ next: (years) => this.resolveYear(years) });
    this.lookup.terms().subscribe({ next: (terms) => this.resolveTerm(terms) });
  }

  setYear(id: string): void {
    this.yearIdSig.set(id);
    store(YEAR_KEY, id);
    // Keep a term that belongs to the new year; otherwise prefer current, then first.
    const inYear = this.termsSig().filter((t) => !id || t.academicYearId === id);
    if (!inYear.some((t) => t.id === this.termIdSig())) {
      const next = inYear.find((t) => t.isCurrent) ?? inYear[0];
      this.setTerm(next?.id ?? '');
    }
  }

  setTerm(id: string): void {
    this.termIdSig.set(id);
    store(TERM_KEY, id);
  }

  private resolveYear(years: YearOption[]): void {
    this.yearsSig.set(years);
    const saved = this.yearIdSig();
    if (!saved || !years.some((y) => y.id === saved)) {
      const active = years.find((y) => y.isActive) ?? years[0];
      this.yearIdSig.set(active?.id ?? '');
    }
  }

  private resolveTerm(terms: TermOption[]): void {
    this.termsSig.set(terms);
    const saved = this.termIdSig();
    const inYear = terms.filter((t) => !this.yearIdSig() || t.academicYearId === this.yearIdSig());
    const pool = inYear.length > 0 ? inYear : terms;
    if (!saved || !pool.some((t) => t.id === saved)) {
      const current = pool.find((t) => t.isCurrent) ?? pool[0];
      this.termIdSig.set(current?.id ?? '');
    }
  }
}
