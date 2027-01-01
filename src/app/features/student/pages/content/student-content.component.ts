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
import { forkJoin } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { ResourceType } from '../../../../shared/models/curriculum.enums';
import { SectionNotice, WeekResource } from '../../../curriculum/models/curriculum.models';
import { MeService, MyNotice, MySection, MyWeekContent } from '../../services/me.service';

interface MyCourse {
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
}

/** One week of the selected course, already flattened into what the page draws. */
interface MyWeekView {
  /** Synthetic id: the week is keyed by its section and number, the API sends no row id. */
  id: string;
  weekNumber: number;
  title: string;
  objectives: string | null;
  resources: WeekResource[];
  notices: SectionNotice[];
}

/**
 * The student's weekly content: the published weeks of the courses they are enrolled in, the
 * resources published for each week, and the notices their own sections received.
 *
 * Nothing here can edit, publish or count drafts — those belong to the staff page. The course
 * list is the student's own enrolment, so it never offers a course they are not sitting in.
 *
 * Every read goes through /api/me/*: the sections come from the caller's own enrolment and each
 * week is fetched for the caller's own section, so a student never needs the faculty-wide
 * curriculum permission to see their own course.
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
  private readonly me = inject(MeService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);

  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly loading = signal(true);
  readonly courses = signal<MyCourse[]>([]);
  readonly weeks = signal<MyWeekView[]>([]);
  /** The section announcements that are not tied to a week; the week ones ride with their week. */
  readonly notices = signal<SectionNotice[]>([]);
  readonly sections = signal<MySection[]>([]);
  readonly selected = signal<string | null>(null);
  readonly expandedWeekId = signal<string | null>(null);

  /** Guards against a slow answer for the previous course landing on the current one. */
  private weekRequest = 0;

  readonly courseOptions = computed(() => {
    this.langChanged();
    return this.courses().map((c) => ({
      value: c.courseOfferingId,
      label: `${c.courseCode} — ${c.courseTitle}`,
    }));
  });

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
    this.notices().filter((n) => !n.curriculumWeekId && this.mySectionIds().has(n.sectionId)),
  );

  /** Weeks of the selected course, newest number last, as the term teaches them. */
  readonly courseWeeks = computed(() =>
    this.weeks().slice().sort((a, b) => a.weekNumber - b.weekNumber),
  );

  constructor() {
    effect(() => {
      // A term switch reloads the courses; the weeks follow the same term on the API side.
      this.academic.termId();
      untracked(() => this.load());
    });
    effect(() => {
      // Picking another course loads that course's weeks for the student's own section.
      const course = this.selected();
      untracked(() => {
        if (course) this.loadWeeks(course);
      });
    });
  }

  load() {
    this.loading.set(true);
    this.me.notices().subscribe({
      next: (rows) => this.notices.set(rows.map((n) => this.toNotice(n))),
      error: () => this.notices.set([]),
    });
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
        const current = this.selected();
        if (!current || !courses.some((c) => c.courseOfferingId === current)) {
          this.selected.set(courses[0]?.courseOfferingId ?? null);
        }
        if (!courses.length) {
          this.weeks.set([]);
          this.loading.set(false);
          return;
        }
        // The selected course may not have changed (a term switch keeps it), so load it here
        // too; the request counter makes the later of two identical loads the one that lands.
        this.loadWeeks(this.selected() ?? courses[0].courseOfferingId);
      },
      error: () => {
        this.sections.set([]);
        this.courses.set([]);
        this.weeks.set([]);
        this.loading.set(false);
      },
    });
  }

  /**
   * The course's weeks, one request per week for the student's own section. The term's week
   * count is what bounds the walk: a term of thirteen weeks asks thirteen times, and a week
   * the doctor has not written yet answers null and is simply not drawn.
   */
  private loadWeeks(courseOfferingId: string) {
    const section = this.sections().find((s) => s.courseOfferingId === courseOfferingId);
    if (!section) {
      this.weeks.set([]);
      this.loading.set(false);
      return;
    }
    const request = ++this.weekRequest;
    const count = this.weekCount();
    this.loading.set(true);
    forkJoin(
      Array.from({ length: count }, (_, index) =>
        this.me.weekContent(section.sectionId, index + 1),
      ),
    ).subscribe({
      next: (rows) => {
        if (request !== this.weekRequest) return;
        const weeks = rows
          .filter((week): week is MyWeekContent => !!week)
          .map((week) => this.toView(section, week));
        this.weeks.set(weeks);
        this.loading.set(false);
      },
      error: () => {
        if (request !== this.weekRequest) return;
        this.weeks.set([]);
        this.loading.set(false);
      },
    });
  }

  /** One API notice → the shape the template draws. */
  private toNotice(notice: MyNotice): SectionNotice {
    return {
      id: notice.id,
      sectionId: notice.sectionId,
      sectionNumber: notice.sectionNumber,
      curriculumWeekId: notice.curriculumWeekId,
      weekNumber: notice.weekNumber,
      tA_Id: '',
      tA_Name: notice.taName,
      content: notice.content,
      createdAt: notice.createdAt,
    };
  }

  /** The term's teaching weeks; a term with no dates falls back to a full term's worth. */
  private weekCount(): number {
    return Math.min(this.academic.termWeeks().length || 16, 30);
  }

  /** One API week → the shape the template already draws. */
  private toView(section: MySection, week: MyWeekContent): MyWeekView {
    const id = `${section.sectionId}|${week.weekNumber}`;
    return {
      id,
      weekNumber: week.weekNumber,
      title: week.title,
      objectives: week.objectives,
      resources: week.resources.map((r) => ({ ...r, curriculumWeekId: id })),
      notices: week.notices.map((n) => ({
        id: `${id}|${n.createdAt}`,
        sectionId: section.sectionId,
        sectionNumber: section.sectionNumber,
        curriculumWeekId: id,
        weekNumber: week.weekNumber,
        tA_Id: '',
        tA_Name: n.taName,
        content: n.content,
        createdAt: n.createdAt,
      })),
    };
  }

  resourcesOf(weekId: string): WeekResource[] {
    return this.weeks().find((w) => w.id === weekId)?.resources ?? [];
  }

  noticesOf(weekId: string): SectionNotice[] {
    return this.weeks().find((w) => w.id === weekId)?.notices ?? [];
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
