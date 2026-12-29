import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Card } from '@openng/optimus-ui/card';
import { map } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { userInitial } from '../../../../shared/utils/user-display';
import { ProfileGradesCardsComponent } from '../../components/profile-grades-cards/profile-grades-cards.component';
import { ProfileGradesTableComponent } from '../../components/profile-grades-table/profile-grades-table.component';
import { ProfileHistoryCardsComponent } from '../../components/profile-history-cards/profile-history-cards.component';
import { ProfileHistoryTableComponent } from '../../components/profile-history-table/profile-history-table.component';
import { ProfileSectionsCardsComponent } from '../../components/profile-sections-cards/profile-sections-cards.component';
import { ProfileSectionsTableComponent } from '../../components/profile-sections-table/profile-sections-table.component';
import {
  ProfileAttendanceItem,
  ProfileGradeRow,
  ProfileScheduleSlot,
  ProfileSummary,
} from '../../models/student-profile.models';
import { StudentProfileService } from '../../services/student-profile.service';
import { refuseIfForbidden } from '../../../../shared/utils/load-error';

type ProfileTab = 'sections' | 'schedule' | 'attendance' | 'grades';
type ProfileView = 'auto' | 'table' | 'cards';

@Component({
  selector: 'app-student-profile',

  imports: [
    ButtonDirective,
    Card,
    FormsModule,
    TranslatePipe,
    SelectButton,
    Skeleton,
    TableModule,
    Tabs,
    TabList,
    Tab,
    TabPanels,
    TabPanel,
    Tag,
    Tooltip,
    ShortTimePipe,
    WeekdayPipe,
    ProfileSectionsTableComponent,
    ProfileSectionsCardsComponent,
    ProfileGradesTableComponent,
    ProfileGradesCardsComponent,
    ProfileHistoryTableComponent,
    ProfileHistoryCardsComponent,
  ],
  templateUrl: './student-profile.component.html',
})
export class StudentProfileComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(StudentProfileService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);

  readonly tab = signal<ProfileTab>('sections');
  readonly view = signal<ProfileView>('auto');

  readonly summary = signal<ProfileSummary | null>(null);
  readonly schedule = signal<ProfileScheduleSlot[] | null>(null);
  readonly attendance = signal<ProfileAttendanceItem[] | null>(null);
  readonly grades = signal<ProfileGradeRow[] | null>(null);
  readonly loadingSummary = signal(false);
  /** A load that failed for a reason other than a refusal; the page says so instead of going blank. */
  readonly failed = signal(false);
  readonly loadingTab = signal(false);
  private loadedKey = '';

  readonly initials = computed(() => userInitial(this.summary()?.student.name ?? '?'));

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

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as ProfileView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as ProfileView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  /** Official weekly slots, grouped Sunday-first. */
  readonly scheduleDays = computed(() => {
    const groups = new Map<number, ProfileScheduleSlot[]>();
    for (const row of this.schedule() ?? []) {
      const list = groups.get(row.dayOfWeek);
      if (list) list.push(row);
      else groups.set(row.dayOfWeek, [row]);
    }
    return [...groups.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([day, rows]) => ({
        day,
        rows: rows.sort((x, y) => x.startTime.localeCompare(y.startTime)),
      }));
  });

  readonly scheduleCount = computed(() =>
    this.scheduleDays().reduce((n, d) => n + d.rows.length, 0),
  );

  constructor() {
    this.route.paramMap.subscribe((p) => {
      const id = p.get('studentId');
      if (id) this.load(id);
      else this.summary.set(null);
    });
    effect(() => {
      this.academic.termId();
      const id = this.route.snapshot.paramMap.get('studentId');
      if (id) this.load(id);
    });
  }

  selectTab(tab: ProfileTab) {
    this.tab.set(tab);
    const id = this.route.snapshot.paramMap.get('studentId');
    if (id) this.ensureTab(id, tab);
  }

  /** The failure line's retry: forget the cached key and read the student again. */
  protected reload(): void {
    const id = this.route.snapshot.paramMap.get('studentId');
    if (!id) return;
    this.loadedKey = '';
    this.failed.set(false);
    this.load(id);
  }

  private load(id: string) {
    const term = this.academic.termId() || '';
    const key = `${id}|${term}`;
    if (key === this.loadedKey) return;
    this.loadedKey = key;
    this.summary.set(null);
    this.schedule.set(null);
    this.attendance.set(null);
    this.grades.set(null);
    this.loadingSummary.set(true);
    this.api.summary(id, this.academic.termId() || undefined).subscribe({
      next: (s) => {
        this.summary.set(s);
        this.loadingSummary.set(false);
        this.ensureTab(id, this.tab());
      },
      error: (err) => {
        this.loadingSummary.set(false);
        if (!refuseIfForbidden(err, this.router)) this.failed.set(true);
      },
    });
  }

  private ensureTab(id: string, tab: ProfileTab) {
    const term = this.academic.termId() || undefined;
    if (tab === 'schedule') {
      if (this.schedule() !== null || this.loadingTab()) return;
      this.loadingTab.set(true);
      this.api.schedule(id, term).subscribe({
        next: (rows) => {
          this.schedule.set(rows);
          this.loadingTab.set(false);
        },
        error: () => {
          this.loadingTab.set(false);
        },
      });
      return;
    }
    if (tab === 'attendance') {
      if (this.attendance() !== null || this.loadingTab()) return;
      this.loadingTab.set(true);
      this.api.attendance(id, term).subscribe({
        next: (rows) => {
          this.attendance.set(rows);
          this.loadingTab.set(false);
        },
        error: () => {
          this.loadingTab.set(false);
        },
      });
      return;
    }
    if (tab === 'grades') {
      if (this.grades() !== null || this.loadingTab()) return;
      this.loadingTab.set(true);
      this.api.grades(id, term).subscribe({
        next: (rows) => {
          this.grades.set(rows);
          this.loadingTab.set(false);
        },
        error: () => {
          this.loadingTab.set(false);
        },
      });
    }
  }
}
