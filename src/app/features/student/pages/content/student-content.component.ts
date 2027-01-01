import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionPanel,
} from '@openng/optimus-ui/accordion';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tag } from '@openng/optimus-ui/tag';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { ResourceType } from '../../../../shared/models/curriculum.enums';
import {
  CurriculumWeek,
  SectionNotice,
  WeekResource,
} from '../../../curriculum/models/curriculum.models';
import { CurriculumResourcesService } from '../../../curriculum/services/curriculum-resources.service';
import { CurriculumWeeksService } from '../../../curriculum/services/curriculum-weeks.service';
import { SectionNoticesService } from '../../../curriculum/services/section-notices.service';
import { MeService, MySection } from '../../services/me.service';

interface MyCourse {
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
}

/**
 * The student's weekly content: the published weeks of the courses they are enrolled in, the
 * resources published for each week, and the notices their own sections received.
 *
 * Nothing here can edit, publish or count drafts — those belong to the staff page. The course
 * list is the student's own enrolment, so it never offers a course they are not sitting in.
 */
@Component({
  selector: 'app-student-content',
  imports: [
    LoadingPanelComponent,
    FormsModule,
    TranslatePipe,
    Select,
    Skeleton,
    Tag,
    Accordion,
    AccordionPanel,
    AccordionHeader,
    AccordionContent,
    LocalizedDatePipe,
  ],
  templateUrl: './student-content.component.html',
})
export class StudentContentComponent {
  private readonly weeksApi = inject(CurriculumWeeksService);
  private readonly resourcesApi = inject(CurriculumResourcesService);
  private readonly noticesApi = inject(SectionNoticesService);
  private readonly me = inject(MeService);
  private readonly academic = inject(AcademicContextService);
  private readonly auth = inject(AuthStore);
  private readonly translate = inject(TranslateService);

  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly loading = signal(true);
  readonly courses = signal<MyCourse[]>([]);
  readonly weeks = signal<CurriculumWeek[]>([]);
  readonly resources = signal<WeekResource[]>([]);
  readonly notices = signal<SectionNotice[]>([]);
  readonly sections = signal<MySection[]>([]);
  readonly selected = signal<string | null>(null);
  readonly expandedWeekId = signal<string | null>(null);

  /** The course whose content is on screen; its code is what the section notices are matched on. */
  readonly selectedCourse = computed(
    () => this.courses().find((c) => c.courseOfferingId === this.selected()) ?? null,
  );

  readonly courseOptions = computed(() => {
    this.langChanged();
    return this.courses().map((c) => ({
      value: c.courseOfferingId,
      label: `${c.courseCode} — ${c.courseTitle}`,
    }));
  });

  /** Weeks of the selected course, newest number last, as the term teaches them. */
  readonly courseWeeks = computed(() =>
    this.weeks()
      .filter((w) => w.courseOfferingId === this.selected())
      .slice()
      .sort((a, b) => a.weekNumber - b.weekNumber),
  );

  /** The student's own section in the selected course, which is what notices are attached to. */
  private readonly mySectionIds = computed(
    () =>
      new Set(
        this.sections()
          .filter((s) => s.courseOfferingId === this.selected())
          .map((s) => s.sectionId),
      ),
  );

  /** Announcements not tied to a week: they open the course's content. */
  readonly generalNotices = computed(() =>
    this.notices().filter(
      (n) => !n.curriculumWeekId && this.mySectionIds().has(n.sectionId),
    ),
  );

  constructor() {
    effect(() => {
      // A term switch reloads the courses; the weeks follow the same term on the API side.
      this.academic.termId();
      untracked(() => this.load());
    });
  }

  load() {
    this.loading.set(true);
    this.me.sections().subscribe({
      next: (rows) => {
        this.sections.set(rows);
        // The course list is the student's own enrolment, one entry per course they sit in.
        const courses: MyCourse[] = [];
        for (const row of rows) {
          if (!courses.some((c) => c.courseOfferingId === row.courseOfferingId)) {
            courses.push({
              courseOfferingId: row.courseOfferingId,
              courseCode: row.courseCode,
              courseTitle: row.courseTitle,
            });
          }
        }
        this.courses.set(courses);
        if (!this.selected() || !courses.some((c) => c.courseOfferingId === this.selected())) {
          this.selected.set(courses[0]?.courseOfferingId ?? null);
        }
      },
      error: () => {
        this.sections.set([]);
        this.courses.set([]);
      },
    });
    this.weeksApi.list().subscribe({
      next: (weeks) => this.weeks.set(weeks),
      error: () => this.weeks.set([]),
    });
    this.resourcesApi.list().subscribe({
      next: (rows) => this.resources.set(rows),
      error: () => this.resources.set([]),
    });
    this.noticesApi.list().subscribe({
      next: (rows) => this.notices.set(rows),
      error: () => this.notices.set([]),
      complete: () => this.loading.set(false),
    });
  }

  resourcesOf(weekId: string): WeekResource[] {
    return this.resources().filter((r) => r.curriculumWeekId === weekId);
  }

  noticesOf(weekId: string): SectionNotice[] {
    return this.notices().filter(
      (n) => n.curriculumWeekId === weekId && this.mySectionIds().has(n.sectionId),
    );
  }

  resourceIcon(type: ResourceType): string {
    switch (type) {
      case ResourceType.Pdf:
        return 'pi pi-file-pdf';
      case ResourceType.Slides:
        return 'pi pi-desktop';
      case ResourceType.Video:
        return 'pi pi-video';
      case ResourceType.Link:
        return 'pi pi-link';
      default:
        return 'pi pi-file';
    }
  }

  resourceTypeKey(type: ResourceType): string {
    switch (type) {
      case ResourceType.Pdf:
        return 'curriculum.pdf';
      case ResourceType.Slides:
        return 'curriculum.slides';
      case ResourceType.Video:
        return 'curriculum.video';
      case ResourceType.Link:
        return 'curriculum.link';
      default:
        return 'curriculum.other';
    }
  }

  onWeekChange(value: unknown) {
    this.expandedWeekId.set(typeof value === 'string' ? value : null);
  }
}
