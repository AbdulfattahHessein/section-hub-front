import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { LookupService } from '../../../../core/lookup/lookup.service';
import { TermEmptyComponent } from '../../../../shared/empty/term-empty.component';
import { UserType } from '../../../../core/auth/user-type';
import { RouterLink } from '@angular/router';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { ScheduleDayComponent } from '../../components/schedule-day/schedule-day.component';
import { ScheduleGridComponent } from '../../components/schedule-grid/schedule-grid.component';
import { dateOnly } from '../../../../shared/utils/stamp';
import { Slot } from '../../models/section.models';
import { SlotsService } from '../../services/slots.service';

type ScheduleView = 'auto' | 'table' | 'cards';

@Component({
  selector: 'app-schedule-list',

  imports: [LoadingPanelComponent, 
    FormsModule,
    ButtonDirective,
    TranslatePipe,
    SelectButton,
    Skeleton,
    Tooltip,
    ScheduleDayComponent,
    ScheduleGridComponent,
    WeekdayPipe,
    RouterLink,
    TermEmptyComponent,
  ],
  templateUrl: './schedule-list.component.html',
})
export class ScheduleListComponent {
  private readonly api = inject(SlotsService);
  private readonly academic = inject(AcademicContextService);
  private readonly auth = inject(AuthStore);
  private readonly lookup = inject(LookupService);

  /**
   * This page lists the sections a student is enrolled in. A TA is never enrolled in the
   * sections they teach, so for staff the page is empty by construction and the search page is
   * the one that answers the same question.
   */
  readonly isStudent = computed(() => this.auth.user()?.userType === UserType.Student);

  /** A term with no courses has no week to draw: that is the only case that needs explaining. */
  readonly termHasNoOfferings = signal(false);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);

  readonly view = signal<ScheduleView>('auto');

  readonly slots = signal<Slot[]>([]);
  readonly loading = signal(false);
  readonly display = signal<'list' | 'grid'>('list');

  /** Tailwind's `sm` breakpoint, so "auto" agrees with the cards' grid. */
  private readonly isMobile = toSignal(
    this.breakpoints.observe('(max-width: 639px)').pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** Forced mode, or table/cards by screen size in auto. */
  readonly effectiveView = computed<'table' | 'cards'>(() => {
    const mode = this.view();
    return mode === 'auto' ? (this.isMobile() ? 'cards' : 'table') : mode;
  });

  /** True once the term is over: these slots do not meet again until the next one. */
  readonly termEnded = computed(() => this.academic.termEnded());

  /** Whether a next term is on the calendar, so the banner can promise a date or say there is none. */
  readonly hasNextTerm = computed(() => !!this.academic.nextTerm());

  readonly termEndLabel = computed(() => dateOnly(this.academic.currentTerm()?.endDate));
  readonly nextTermLabel = computed(() => dateOnly(this.academic.nextTerm()?.startDate));

  /**
   * The student's own clashes, one entry per slot that holds more than one section. Three
   * courses at Monday 10:00 are one problem to solve, not three: the reader needs to know which
   * hours are impossible, not how many pairs can be formed from them.
   */
  readonly clashes = computed(() => {
    const rows = this.slots();
    const groups = new Map<string, { dayOfWeek: number; start: string; end: string; courses: string[] }>();
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const a = rows[i];
        const b = rows[j];
        if (a.dayOfWeek !== b.dayOfWeek) continue;
        // Half-open, like the API: a slot that ends when another starts is not a clash.
        if (a.startTime >= b.endTime || b.startTime >= a.endTime) continue;
        const start = a.startTime < b.startTime ? a.startTime : b.startTime;
        const end = a.endTime > b.endTime ? a.endTime : b.endTime;
        const key = `${a.dayOfWeek}|${start}|${end}`;
        const group = groups.get(key) ?? { dayOfWeek: a.dayOfWeek, start, end, courses: [] };
        for (const row of [a, b]) {
          const label = `${row.courseCode} ${row.sectionNumber}`;
          if (!group.courses.includes(label)) group.courses.push(label);
        }
        groups.set(key, group);
      }
    }
    return [...groups.values()].sort(
      (x, y) => x.dayOfWeek - y.dayOfWeek || x.start.localeCompare(y.start),
    );
  });

  readonly days = computed(() => {
    const groups = new Map<number, Slot[]>();
    for (const s of this.slots()) {
      const list = groups.get(s.dayOfWeek);
      if (list) list.push(s);
      else groups.set(s.dayOfWeek, [s]);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  });

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  protected readonly displayOptions = computed(() => {
    this.langChanged();
    return [
      { label: this.translate.instant('sections.listView'), value: 'list' as const },
      { label: this.translate.instant('sections.gridView'), value: 'grid' as const },
    ];
  });

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as ScheduleView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as ScheduleView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  constructor() {
    effect(() => {
      this.academic.termId();
      this.load();
    });
  }

  load() {
    this.loading.set(true);
    const term = this.academic.termId();
    this.lookup.offerings(term ? { termId: term } : undefined).subscribe({
      next: (rows) => this.termHasNoOfferings.set(rows.length === 0),
      error: () => this.termHasNoOfferings.set(false),
    });
    this.api.list(undefined, this.academic.termId() || undefined).subscribe({
      next: (r) => {
        this.slots.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }
}
