import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { forkJoin, map } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { dateOnly } from '../../../../shared/utils/stamp';
import { ScheduleDayComponent } from '../../../sections/components/schedule-day/schedule-day.component';
import { ScheduleGridComponent } from '../../../sections/components/schedule-grid/schedule-grid.component';
import { Slot } from '../../../sections/models/section.models';
import { MeService } from '../../services/me.service';

type View = 'auto' | 'table' | 'cards';

/**
 * The student's own week: the slots of the sections they are enrolled in, and nothing else.
 *
 * It is its own page rather than a mode of the staff schedule because the two answer different
 * questions — a student wants their week and the hours that clash in it, a TA wants the sections
 * they teach. The week comes from /api/me/timetable, which scopes the rows to the caller's own
 * enrolment, so there is no section picker here and no schedule permission behind it.
 */
@Component({
  selector: 'app-student-timetable',
  imports: [
    LoadingPanelComponent,
    FormsModule,
    TranslatePipe,
    SelectButton,
    Skeleton,
    ScheduleDayComponent,
    ScheduleGridComponent,
  ],
  templateUrl: './student-timetable.component.html',
})
export class StudentTimetableComponent {
  private readonly me = inject(MeService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);

  readonly slots = signal<Slot[]>([]);
  readonly loading = signal(true);
  readonly display = signal<'list' | 'grid'>('list');
  readonly view = signal<View>('auto');

  private readonly isMobile = toSignal(
    this.breakpoints.observe('(max-width: 639px)').pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  readonly effectiveView = computed<'table' | 'cards'>(() => {
    const mode = this.view();
    return mode === 'auto' ? (this.isMobile() ? 'cards' : 'table') : mode;
  });

  readonly termEnded = computed(() => this.academic.termEnded());
  readonly hasNextTerm = computed(() => !!this.academic.nextTerm());
  readonly termEndLabel = computed(() => dateOnly(this.academic.currentTerm()?.endDate));
  readonly nextTermLabel = computed(() => dateOnly(this.academic.nextTerm()?.startDate));

  /** Hours that hold more than one of the student's sections: one problem, not three pairs. */
  readonly clashes = computed(() => {
    const rows = this.slots();
    const groups = new Map<
      string,
      { dayOfWeek: number; start: string; end: string; courses: string[] }
    >();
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
    for (const slot of this.slots()) {
      const list = groups.get(slot.dayOfWeek);
      if (list) list.push(slot);
      else groups.set(slot.dayOfWeek, [slot]);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  });

  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly displayOptions = computed(() => {
    this.langChanged();
    return [
      { label: this.translate.instant('sections.listView'), value: 'list' as const },
      { label: this.translate.instant('sections.gridView'), value: 'grid' as const },
    ];
  });

  readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      { label: this.translate.instant('view.table'), value: 'table' as View, icon: 'pi pi-table' },
      { label: this.translate.instant('view.cards'), value: 'cards' as View, icon: 'pi pi-th-large' },
    ];
  });

  constructor() {
    effect(() => {
      this.academic.termId();
      this.load();
    });
  }

  /**
   * The coming week, flattened back into the weekly slots this page draws: the endpoint answers
   * day by day, and a slot that meets on two days is two rows there and two entries here.
   */
  load() {
    this.loading.set(true);
    forkJoin({ week: this.me.timetable(), mine: this.me.sections() }).subscribe({
      next: ({ week, mine }) => {
        const taOf = new Map(mine.map((s) => [s.sectionId, s.taName ?? '']));
        const seen = new Set<string>();
        const rows: Slot[] = [];
        for (const day of week.days) {
          for (const row of day.rows) {
            const id = `${row.sectionId}|${row.dayOfWeek}|${row.startTime}|${row.endTime}`;
            if (seen.has(id)) continue;
            seen.add(id);
            rows.push({
              id,
              sectionId: row.sectionId,
              sectionNumber: row.sectionNumber,
              courseCode: row.courseCode,
              courseTitle: row.courseTitle,
              venueId: row.venueId,
              venueName: row.venueName,
              taName: taOf.get(row.sectionId) ?? '',
              dayOfWeek: row.dayOfWeek,
              startTime: row.startTime,
              endTime: row.endTime,
            });
          }
        }
        this.slots.set(rows);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
