import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import type { Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { TermEmptyComponent } from '../../../../shared/empty/term-empty.component';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { formatWeekRange } from '../../../../shared/utils/term-weeks';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import {
  LastOfferingKey,
  pickOffering,
  rememberOffering,
} from '../../../../shared/utils/last-offering';
import {
  NoticeFormModalComponent,
  NoticeFormValue,
} from '../../components/notice-form-modal/notice-form-modal.component';
import {
  ResourceFormModalComponent,
  ResourceFormValue,
} from '../../components/resource-form-modal/resource-form-modal.component';
import {
  WeekChoice,
  WeekFormModalComponent,
  WeekFormValue,
} from '../../components/week-form-modal/week-form-modal.component';
import { WeekListComponent } from '../../components/week-list/week-list.component';
import {
  CurriculumStats,
  CurriculumWeek,
  SectionNotice,
  SheetWeek,
  WeekResource,
} from '../../models/curriculum.models';
import { CurriculumResourcesService } from '../../services/curriculum-resources.service';
import { CurriculumWeeksService } from '../../services/curriculum-weeks.service';
import { SectionNoticesService } from '../../services/section-notices.service';

type ModalKind = null | 'week' | 'resource' | 'notice';

@Component({
  selector: 'app-curriculum-list',

  imports: [
    TermEmptyComponent,LoadingPanelComponent, 
    FormsModule,
    RouterLink,
    TranslatePipe,
    ButtonDirective,
    Select,
    Skeleton,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    WeekListComponent,
    LocalizedDatePipe,
    WeekFormModalComponent,
    ResourceFormModalComponent,
    NoticeFormModalComponent,
  ],
  templateUrl: './curriculum-list.component.html',
})
export class CurriculumListComponent {
  private readonly weeksApi = inject(CurriculumWeeksService);
  private readonly route = inject(ActivatedRoute);
  private readonly resourcesApi = inject(CurriculumResourcesService);
  private readonly noticesApi = inject(SectionNoticesService);
  private readonly academic = inject(AcademicContextService);
  private readonly auth = inject(AuthStore);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  /** Labels are resolved with `instant`, so re-run when a language file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });
  readonly P = AppPermissions;

  readonly weeks = signal<CurriculumWeek[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly sections = signal<SectionOption[]>([]);
  /** Notices are cached per week and only fetched when that week is expanded. */
  readonly noticesByWeek = signal<Record<string, SectionNotice[]>>({});
  readonly notices = computed(() => Object.values(this.noticesByWeek()).flat());
  readonly loading = signal(false);
  readonly offeringsLoading = signal(false);

  /**
   * A term with no courses yet is a different message from a course with no content: the reader
   * has nothing to pick, and nothing to fix.
   */
  readonly termHasNoOfferings = signal(false);
  /** True while the offering menu is open (used to refresh it after a term switch). */
  readonly offeringsOpen = signal(false);
  readonly filterOfferingId = signal<string | null>(null);
  readonly filterPublished = signal<boolean | null>(null);
  readonly stats = signal<CurriculumStats | null>(null);
  readonly statsLoading = signal(false);
  readonly expandedWeekId = signal<string | null>(null);

  /** The course that actually holds published content, for the "it lives over there" pointer. */
  readonly contentOfferingId = signal<string | null>(null);
  private contentScanStarted = false;

  readonly modal = signal<ModalKind>(null);
  readonly editingWeek = signal<CurriculumWeek | null>(null);
  readonly targetWeek = signal<CurriculumWeek | null>(null);
  readonly editingResource = signal<WeekResource | null>(null);
  readonly editingNotice = signal<SectionNotice | null>(null);
  readonly saving = signal(false);

  /** Term whose offerings are already cached (undefined = not loaded yet). */
  private offeringsTerm: string | undefined;
  private offeringsRequest = 0;
  /** Offering whose sections are already cached (undefined = not loaded yet). */
  private sectionsOffering: string | undefined;
  private readonly loadedNoticeWeeks = new Set<string>();
  private readonly loadingNoticeWeeks = new Set<string>();
  private lastOfferingId: string | null = null;
  /** Which term weeks are teaching weeks: a holiday keeps its number but holds no content. */
  readonly teachingWeeks = signal<Map<number, boolean>>(new Map());

  constructor() {
    // A pointer from a course or section page arrives as ?offeringId=…, so the page opens on
    // that course instead of asking which one.
    const requested = this.route.snapshot.queryParamMap.get('offeringId');
    if (requested) this.filterOfferingId.set(requested);

    // A term switch invalidates the offering cache; the select refetches on open.
    effect(() => {
      const term = this.academic.termId();
      untracked(() => {
        if (this.offeringsTerm === term) return;
        this.offeringsTerm = undefined;
        this.offeringsRequest++;
        this.offeringsLoading.set(false);
        this.offerings.set([]);
        if (this.filterOfferingId()) this.filterOfferingId.set(null);
        // Load eagerly so the page can open on the course this person used last
        // instead of asking them to pick one on every visit.
        this.loadOfferings();
      });
    });
    // Any filter change resets the open item + reload (covers first load).
    effect(() => {
      const offeringId = this.filterOfferingId();
      this.filterPublished();
      this.expandedWeekId.set(null);
      untracked(() => {
        if (offeringId !== this.lastOfferingId) {
          this.lastOfferingId = offeringId;
          this.resetWeekData();
        }
        this.load();
      });
    });
    // The remembered course is stored per person, so it can only be read once the signed-in
    // user is known; without this the page opened on "اختر مقرر الترم أولاً" on every visit.
    effect(() => {
      const user = this.auth.user();
      untracked(() => {
        if (!user || this.filterOfferingId()) return;
        if (this.offerings().length) this.openOnBestCourse(this.offerings());
        else this.loadOfferings();
      });
    });
    // Week types are a staff read: ask for them only when this reader holds terms:view, so a
    // student's page never fires a request it is not allowed to make.
    effect(() => {
      const term = this.academic.termId();
      this.auth.permissions();
      if (!term || !this.auth.has(AppPermissions.termsView)) return;
      untracked(() => {
        if (this.weekTypesTerm === term) return;
        this.weekTypesTerm = term;
        this.weeksApi.termWeekTypes(term).subscribe({
          next: (rows) =>
            this.teachingWeeks.set(new Map(rows.map((r) => [r.weekNumber, r.isTeaching]))),
          error: () => this.teachingWeeks.set(new Map()),
        });
      });
    });
    // Counters belong to the selected offering, so they refresh with it only.
    effect(() => {
      this.filterOfferingId();
      untracked(() => this.loadStats());
    });
  }

  /**
   * The term's week types are a staff read (terms:view). A student's page must not ask for them:
   * the 403 it gets back puts «مش مسموحلك بالحاجة دي» over a page they are allowed to read, and
   * the flags it fills only drive the staff editor. Without them a week counts as teaching, which
   * is the right default for a reader who is only here for the material.
   */
  private weekTypesTerm: string | undefined;

  /** A picked course is the one this person comes back to. */
  onOfferingChange(id: string | null) {
    this.filterOfferingId.set(id);
    rememberOffering(LastOfferingKey.curriculum, id, this.auth.user()?.id);
  }

  offeringLabel(o: OfferingOption) {
    return `${o.courseCode} ${o.courseTitle}`;
  }

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: this.offeringLabel(o) })),
  );

  /** The offering menu was opened: fetch its options on first use. */
  openOfferings() {
    this.offeringsOpen.set(true);
    this.loadOfferings();
  }

  /** Fetch the offering menu options on first open (and after a term switch). */
  loadOfferings() {
    const term = this.academic.termId();
    // The term drives the list; wait for the academic context to resolve.
    if (!term || this.offeringsTerm === term) return;
    const token = ++this.offeringsRequest;
    this.offeringsTerm = term;
    this.offeringsLoading.set(true);
    this.lookup.offerings({ termId: term }).subscribe({
      next: (rows) => {
        if (token !== this.offeringsRequest) return;
        this.offeringsLoading.set(false);
        this.offerings.set(rows);
        this.termHasNoOfferings.set(rows.length === 0);
        const current = this.filterOfferingId();
        if (current && !rows.some((x) => x.id === current)) {
          this.filterOfferingId.set(null);
        }
        // Open on a course instead of asking which one.
        this.openOnBestCourse(rows);
      },
      error: () => {
        if (token !== this.offeringsRequest) return;
        // A student cannot read the faculty's offering list, so the picker asks for the courses
        // they are actually part of instead of showing an empty menu.
        this.weeksApi.myCourses().subscribe({
          next: (rows) => {
            if (token !== this.offeringsRequest) return;
            const options: OfferingOption[] = rows.map((r) => ({
              id: r.courseOfferingId,
              courseId: '',
              termId: term,
              termType: r.termType,
              academicYearName: '',
              courseCode: r.courseCode,
              courseTitle: r.courseTitle,
            }));
            this.offeringsLoading.set(false);
            this.offerings.set(options);
            this.termHasNoOfferings.set(options.length === 0);
            this.openOnBestCourse(options);
          },
          error: () => {
            this.offeringsLoading.set(false);
            this.offeringsTerm = undefined;
          },
        });
      },
    });
  }

  /**
   * Which course the page opens on when the reader has not chosen one: the course they used last,
   * otherwise the one that actually holds published content, otherwise the first in their list.
   * The page is a reader for this week's material, so it must not open on a question.
   */
  private openOnBestCourse(rows: OfferingOption[]) {
    if (this.filterOfferingId() || rows.length === 0) return;
    const remembered = pickOffering(rows, LastOfferingKey.curriculum, this.auth.user()?.id);
    if (remembered) {
      this.filterOfferingId.set(remembered);
      return;
    }
    const candidates = rows.slice(0, 12);
    const tryNext = (index: number) => {
      // The reader picked a course while this ran: their choice wins.
      if (this.filterOfferingId()) return;
      if (index >= candidates.length) {
        this.filterOfferingId.set(candidates[0].id);
        return;
      }
      const row = candidates[index];
      this.weeksApi.list(row.id, true).subscribe({
        next: (weeks) => {
          if (this.filterOfferingId()) return;
          if (weeks.length > 0) {
            this.contentOfferingId.set(row.id);
            this.filterOfferingId.set(row.id);
            return;
          }
          tryNext(index + 1);
        },
        error: () => tryNext(index + 1),
      });
    };
    tryNext(0);
  }

  /** Look once through the other courses for published content, to point the reader at it. */
  private scanForContent(exceptId: string) {
    if (this.contentScanStarted) return;
    this.contentScanStarted = true;
    for (const row of this.offerings().slice(0, 12)) {
      if (row.id === exceptId) continue;
      this.weeksApi.list(row.id, true).subscribe({
        next: (weeks) => {
          if (weeks.length > 0 && !this.contentOfferingId()) this.contentOfferingId.set(row.id);
        },
        error: () => {},
      });
    }
  }

  /** The course to point at when the open one has nothing published. */
  readonly contentElsewhere = computed(() => {
    const id = this.contentOfferingId();
    if (!id || id === this.filterOfferingId()) return null;
    const row = this.offerings().find((o) => o.id === id);
    return row ? { id, label: this.offeringLabel(row) } : null;
  });

  /** True once today is past the term's last day: the list is a record, not a plan. */
  readonly termEnded = computed(() => {
    const term = this.academic.currentTerm();
    if (!term?.endDate) return false;
    const end = new Date(term.endDate);
    if (Number.isNaN(end.getTime())) return false;
    const today = new Date();
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return midnight.getTime() > end.getTime();
  });

  /** The term strip is a jump-to-week nav: open that week and bring it into view. */
  jumpToWeek(weekNumber: number) {
    const row = this.weeks().find((w) => w.weekNumber === weekNumber);
    if (!row) return;
    this.expandedWeekId.set(row.id);
    setTimeout(() => {
      document
        .getElementById(`week-${weekNumber}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  load() {
    const offeringId = this.filterOfferingId();
    if (!offeringId) {
      this.weeks.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.weeksApi.list(offeringId, this.filterPublished() ?? undefined).subscribe({
      next: (rows) => {
        this.weeks.set(rows);
        this.loading.set(false);

        // Land on something useful: inside the term that is the week we are in; outside it, the
        // last week that actually holds published content. Either way the reader opens on
        // material, not on a list they have to scan.
        if (!this.expandedWeekId()) {
          const current = this.currentWeekNumber();
          const published = rows
            .filter((w) => w.isPublished)
            .sort((a, b) => a.weekNumber - b.weekNumber);
          const row =
            (current ? rows.find((w) => w.weekNumber === current) : null) ??
            (current
              ? [...published].reverse().find((w) => w.weekNumber <= current)
              : undefined) ??
            published[published.length - 1];
          if (row) this.expandedWeekId.set(row.id);
        }
        if (rows.length === 0) this.scanForContent(offeringId);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  /** Sections are only needed by the notice form, so they load when it opens. */
  ensureSections() {
    const offeringId = this.filterOfferingId();
    if (!offeringId) {
      this.sections.set([]);
      return;
    }
    if (this.sectionsOffering === offeringId) return;
    this.sectionsOffering = offeringId;
    this.lookup.sections(offeringId).subscribe({
      next: (rows) => {
        if (this.sectionsOffering !== offeringId) return;
        this.sections.set(rows);
      },
      error: () => {
        if (this.sectionsOffering === offeringId) this.sectionsOffering = undefined;
      },
    });
  }

  toggleWeek(id: string | null) {
    this.expandedWeekId.set(id);
    if (id) this.ensureWeekNotices(id);
  }

  /** A week's notices load the first time it is expanded. */
  private ensureWeekNotices(weekId: string, force = false) {
    // The notices query is the staff one (every section of the week). A student may not make it,
    // and asking anyway put a red 403 on a page that was otherwise fine.
    if (!this.auth.has(AppPermissions.noticesCreate)) return;
    if (!force && this.loadedNoticeWeeks.has(weekId)) return;
    if (this.loadingNoticeWeeks.has(weekId)) return;
    this.loadingNoticeWeeks.add(weekId);
    this.noticesApi.list(undefined, weekId).subscribe({
      next: (rows) => {
        this.loadingNoticeWeeks.delete(weekId);
        this.loadedNoticeWeeks.add(weekId);
        this.noticesByWeek.update((map) => ({ ...map, [weekId]: rows }));
      },
      error: () => {
        this.loadingNoticeWeeks.delete(weekId);
      },
    });
  }

  private resetWeekData() {
    this.sectionsOffering = undefined;
    this.sections.set([]);
    this.noticesByWeek.set({});
    this.loadedNoticeWeeks.clear();
    this.loadingNoticeWeeks.clear();
  }

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  /** Offering-level counters — hidden until an offering is selected. */
  loadStats() {
    const oid = this.filterOfferingId();
    if (!oid) {
      this.stats.set(null);
      this.statsLoading.set(false);
      return;
    }
    this.statsLoading.set(true);
    this.weeksApi.stats(oid).subscribe({
      next: (s) => {
        this.stats.set(s);
        this.statsLoading.set(false);
      },
      error: () => {
        this.statsLoading.set(false);
      },
    });
  }

  /** Reload the list and counters (after a change that alters week counts). */
  private refresh() {
    this.load();
    this.loadStats();
  }

  /** Clicking a card toggles its publish filter. */
  togglePublishedFilter(published: boolean) {
    this.filterPublished.update((v) => (v === published ? null : published));
  }

  /** Weeks come from the term, never from a typed number. */
  readonly weekChoices = computed<WeekChoice[]>(() => {
    this.langChanged();
    return this.academic.termWeeks().map((w) => ({
      value: w.number,
      label: `${this.translate.instant('sections.week')} ${w.number} · ${formatWeekRange(w, this.translate.currentLang() || 'ar')}`,
    }));
  });

  /** The term has no start/end yet, so week numbers would mean nothing. */
  readonly termUndated = computed(() => this.academic.termWeeks().length === 0);

  /** Date range per week number, for the rows already stored. */
  readonly weekDates = computed<Record<number, string>>(() => {
    this.langChanged();
    const lang = this.translate.currentLang() || 'ar';
    const out: Record<number, string> = {};
    for (const w of this.academic.termWeeks()) {
      // The row already isolates the range with <bdi dir="ltr">; keep plain text there.
      out[w.number] = formatWeekRange(w, lang).replace(/[\u2066\u2069]/g, '');
    }
    return out;
  });

  /**
   * Every week of the term, with what it holds: the content page is the term's calendar, so a
   * week with nothing written for it still appears — saying so — instead of disappearing, and a
   * holiday or exam week says it is not a teaching week rather than pretending to be empty.
   */
  readonly sheet = computed<SheetWeek[]>(() => {
    this.langChanged();
    const lang = this.translate.currentLang() || 'ar';
    const written = new Map(this.weeks().map((w) => [w.weekNumber, w]));
    const today = new Date();
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

    return this.academic.termWeeks().map((w) => {
      const row = written.get(w.number);
      const start = new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate()).getTime();
      const end = new Date(w.end.getFullYear(), w.end.getMonth(), w.end.getDate()).getTime();
      return {
        number: w.number,
        range: formatWeekRange(w, lang).replace(/[\u2066\u2069]/g, ''),
        isTeaching: this.teachingWeeks().get(w.number) ?? true,
        isCurrent: day >= start && day <= end,
        hasContent: !!row,
        title: row?.title ?? null,
      };
    });
  });

  /** The week today falls in, from the term's own grid — null when the term is over or not started. */
  readonly currentWeekNumber = computed<number | null>(
    () => this.sheet().find((w) => w.isCurrent)?.number ?? null
  );

  nextWeekNumber() {
    const used = this.weeks().map((w) => w.weekNumber);
    const firstFree = this.weekChoices().find((c) => !used.includes(c.value));
    return firstFree?.value ?? Math.max(0, ...used) + 1;
  }

  // ---------- weeks ----------
  openWeekCreate() {
    if (!this.filterOfferingId()) return;
    this.editingWeek.set(null);
    this.modal.set('week');
  }

  openWeekEdit(row: CurriculumWeek) {
    this.editingWeek.set(row);
    this.modal.set('week');
  }

  submitWeek(value: WeekFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editingWeek()
      ? this.weeksApi.update(
          this.editingWeek()!.id,
          Number(value.weekNumber),
          value.title.trim(),
          value.objectives.trim() || null,
        )
      : this.weeksApi.create({
          courseOfferingId: value.courseOfferingId,
          weekNumber: Number(value.weekNumber),
          title: value.title.trim(),
          objectives: value.objectives.trim() || null,
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.refresh();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  togglePublish(row: CurriculumWeek) {
    const call = row.isPublished ? this.weeksApi.unpublish(row.id) : this.weeksApi.publish(row.id);
    call.subscribe({
      next: () => this.refresh(),
    });
  }

  deleteWeek(row: CurriculumWeek) {
    this.weeksApi.delete(row.id).subscribe({
      next: () => this.refresh(),
    });
  }

  // ---------- resources ----------
  openResourceCreate(week: CurriculumWeek) {
    this.targetWeek.set(week);
    this.editingResource.set(null);
    this.modal.set('resource');
  }

  openResourceEdit(week: CurriculumWeek, resource: WeekResource) {
    this.targetWeek.set(week);
    this.editingResource.set(resource);
    this.modal.set('resource');
  }

  submitResource(value: ResourceFormValue) {
    const week = this.targetWeek();
    if (!week || this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editingResource()
      ? this.resourcesApi.update(this.editingResource()!.id, value)
      : this.resourcesApi.create({ ...value, curriculumWeekId: week.id });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  deleteResource(res: WeekResource) {
    this.resourcesApi.delete(res.id).subscribe({
      next: () => this.load(),
    });
  }

  // ---------- notices ----------
  openNoticeCreate(week: CurriculumWeek) {
    this.targetWeek.set(week);
    this.editingNotice.set(null);
    this.ensureSections();
    this.modal.set('notice');
  }

  openNoticeEdit(notice: SectionNotice) {
    this.editingNotice.set(notice);
    this.modal.set('notice');
  }

  submitNotice(value: NoticeFormValue) {
    const week = this.targetWeek();
    if (!week || this.saving()) return;
    this.saving.set(true);
    const editing = this.editingNotice();
    const req: Observable<unknown> = editing
      ? this.noticesApi.update(editing.id, value.content)
      : this.noticesApi.create(value.sectionIds, week.id, value.content);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        if (editing) {
          this.patchCachedNotice(editing.id, value.content);
        } else {
          this.ensureWeekNotices(week.id, true);
        }
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  deleteNotice(n: SectionNotice) {
    this.noticesApi.delete(n.id).subscribe({
      next: () => this.removeCachedNotice(n.id),
    });
  }

  private patchCachedNotice(id: string, content: string) {
    this.noticesByWeek.update((map) => {
      const next: Record<string, SectionNotice[]> = {};
      for (const [weekId, rows] of Object.entries(map)) {
        next[weekId] = rows.map((n) => (n.id === id ? { ...n, content } : n));
      }
      return next;
    });
  }

  private removeCachedNotice(id: string) {
    this.noticesByWeek.update((map) => {
      const next: Record<string, SectionNotice[]> = {};
      for (const [weekId, rows] of Object.entries(map)) {
        next[weekId] = rows.filter((n) => n.id !== id);
      }
      return next;
    });
  }

  closeModal() {
    this.modal.set(null);
  }
}
