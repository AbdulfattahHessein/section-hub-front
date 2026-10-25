import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import type { Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import {
  NoticeFormModalComponent,
  NoticeFormValue,
} from '../../components/notice-form-modal/notice-form-modal.component';
import {
  ResourceFormModalComponent,
  ResourceFormValue,
} from '../../components/resource-form-modal/resource-form-modal.component';
import {
  WeekFormModalComponent,
  WeekFormValue,
} from '../../components/week-form-modal/week-form-modal.component';
import { WeekListComponent } from '../../components/week-list/week-list.component';
import {
  CurriculumStats,
  CurriculumWeek,
  SectionNotice,
  WeekResource,
} from '../../models/curriculum.models';
import { CurriculumResourcesService } from '../../services/curriculum-resources.service';
import { CurriculumWeeksService } from '../../services/curriculum-weeks.service';
import { SectionNoticesService } from '../../services/section-notices.service';

type ModalKind = null | 'week' | 'resource' | 'notice';

@Component({
  selector: 'app-curriculum-list',

  imports: [
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Select,
    Skeleton,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    WeekListComponent,
    WeekFormModalComponent,
    ResourceFormModalComponent,
    NoticeFormModalComponent,
  ],
  templateUrl: './curriculum-list.component.html',
})
export class CurriculumListComponent {
  private readonly weeksApi = inject(CurriculumWeeksService);
  private readonly resourcesApi = inject(CurriculumResourcesService);
  private readonly noticesApi = inject(SectionNoticesService);
  private readonly academic = inject(AcademicContextService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  readonly P = AppPermissions;

  readonly weeks = signal<CurriculumWeek[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly sections = signal<SectionOption[]>([]);
  readonly notices = signal<SectionNotice[]>([]);
  readonly loading = signal(false);
  readonly filterOfferingId = signal<string | null>(null);
  readonly filterPublished = signal<boolean | null>(null);
  readonly stats = signal<CurriculumStats | null>(null);
  readonly statsLoading = signal(false);
  readonly expandedWeekId = signal<string | null>(null);

  readonly modal = signal<ModalKind>(null);
  readonly editingWeek = signal<CurriculumWeek | null>(null);
  readonly targetWeek = signal<CurriculumWeek | null>(null);
  readonly editingResource = signal<WeekResource | null>(null);
  readonly editingNotice = signal<SectionNotice | null>(null);
  readonly saving = signal(false);

  constructor() {
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
          }
        },
      });
    });
    // Any filter change resets the open item + reload (covers first load).
    effect(() => {
      this.filterOfferingId();
      this.filterPublished();
      this.expandedWeekId.set(null);
      untracked(() => this.load());
    });
    // Counters belong to the selected offering, so they refresh with it only.
    effect(() => {
      this.filterOfferingId();
      untracked(() => this.loadStats());
    });
  }

  offeringLabel(o: OfferingOption) {
    return `${o.courseCode} ${o.courseTitle}`;
  }

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: this.offeringLabel(o) })),
  );

  load() {
    this.loading.set(true);
    this.weeksApi
      .list(this.filterOfferingId() || undefined, this.filterPublished() ?? undefined)
      .subscribe({
        next: (rows) => {
          this.weeks.set(rows);
          this.loading.set(false);
          this.loadSectionsAndNotices();
        },
        error: (err) => {
          this.loading.set(false);
        },
      });
  }

  loadSectionsAndNotices() {
    const oid = this.filterOfferingId();
    if (!oid) {
      this.sections.set([]);
      this.notices.set([]);
      return;
    }
    this.lookup.sections(oid).subscribe({
      next: (s) => {
        this.sections.set(s);
        this.notices.set([]);
        for (const sec of s) {
          this.noticesApi.list(sec.id).subscribe({
            next: (rows) => this.notices.update((all) => [...all, ...rows]),
          });
        }
      },
    });
  }

  toggleWeek(id: string) {
    this.expandedWeekId.update((cur) => (cur === id ? null : id));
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

  nextWeekNumber() {
    return Math.max(0, ...this.weeks().map((w) => w.weekNumber)) + 1;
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
    this.modal.set('notice');
  }

  openNoticeEdit(notice: SectionNotice) {
    this.editingNotice.set(notice);
    this.modal.set('notice');
  }

  submitNotice(value: NoticeFormValue) {
    const week = this.targetWeek();
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editingNotice()
      ? this.noticesApi.update(this.editingNotice()!.id, value.content)
      : this.noticesApi.create(value.sectionIds, week!.id, value.content);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSectionsAndNotices();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  deleteNotice(n: SectionNotice) {
    this.noticesApi.delete(n.id).subscribe({
      next: () => this.loadSectionsAndNotices(),
    });
  }

  closeModal() {
    this.modal.set(null);
  }
}
