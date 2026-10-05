import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import {
  CurriculumWeek,
  SectionNotice,
  WeekResource,
} from '../../models/curriculum.models';
import { CurriculumResourcesService } from '../../services/curriculum-resources.service';
import { CurriculumWeeksService } from '../../services/curriculum-weeks.service';
import { SectionNoticesService } from '../../services/section-notices.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { WeekListComponent } from '../../components/week-list/week-list.component';
import {
  WeekFormModalComponent,
  WeekFormValue,
} from '../../components/week-form-modal/week-form-modal.component';
import {
  ResourceFormModalComponent,
  ResourceFormValue,
} from '../../components/resource-form-modal/resource-form-modal.component';
import {
  NoticeFormModalComponent,
  NoticeFormValue,
} from '../../components/notice-form-modal/notice-form-modal.component';

type ModalKind = null | 'week' | 'resource' | 'notice';

@Component({
  selector: 'app-curriculum-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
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
  readonly error = signal<string | null>(null);
  readonly filterOfferingId = signal('');
  readonly expandedWeekId = signal<string | null>(null);

  readonly modal = signal<ModalKind>(null);
  readonly editingWeek = signal<CurriculumWeek | null>(null);
  readonly targetWeek = signal<CurriculumWeek | null>(null);
  readonly editingResource = signal<WeekResource | null>(null);
  readonly editingNotice = signal<SectionNotice | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
            this.expandedWeekId.set(null);
            this.load();
          }
        },
      });
    });
    this.load();
  }

  offeringLabel(o: OfferingOption): string {
    return `${o.courseCode} ${o.courseTitle}`;
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.weeksApi.list(this.filterOfferingId() || undefined).subscribe({
      next: (rows) => {
        this.weeks.set(rows);
        this.loading.set(false);
        this.loadSectionsAndNotices();
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  loadSectionsAndNotices(): void {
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

  onFilterOffering(value: string): void {
    this.filterOfferingId.set(value);
    this.expandedWeekId.set(null);
    this.load();
  }

  toggleWeek(id: string): void {
    this.expandedWeekId.update((cur) => (cur === id ? null : id));
  }

  nextWeekNumber(): number {
    return Math.max(0, ...this.weeks().map((w) => w.weekNumber)) + 1;
  }

  // ---------- weeks ----------
  openWeekCreate(): void {
    if (!this.filterOfferingId()) return;
    this.editingWeek.set(null);
    this.formError.set(null);
    this.modal.set('week');
  }

  openWeekEdit(row: CurriculumWeek): void {
    this.editingWeek.set(row);
    this.formError.set(null);
    this.modal.set('week');
  }

  submitWeek(value: WeekFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingWeek()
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
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  togglePublish(row: CurriculumWeek): void {
    const call = row.isPublished ? this.weeksApi.unpublish(row.id) : this.weeksApi.publish(row.id);
    call.subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  deleteWeek(row: CurriculumWeek): void {
    this.weeksApi.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  // ---------- resources ----------
  openResourceCreate(week: CurriculumWeek): void {
    this.targetWeek.set(week);
    this.editingResource.set(null);
    this.formError.set(null);
    this.modal.set('resource');
  }

  openResourceEdit(week: CurriculumWeek, resource: WeekResource): void {
    this.targetWeek.set(week);
    this.editingResource.set(resource);
    this.formError.set(null);
    this.modal.set('resource');
  }

  submitResource(value: ResourceFormValue): void {
    const week = this.targetWeek();
    if (!week || this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingResource()
      ? this.resourcesApi.update(this.editingResource()!.id, value)
      : this.resourcesApi.create({ ...value, curriculumWeekId: week.id });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  deleteResource(res: WeekResource): void {
    this.resourcesApi.delete(res.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  // ---------- notices ----------
  openNoticeCreate(week: CurriculumWeek): void {
    this.targetWeek.set(week);
    this.editingNotice.set(null);
    this.formError.set(null);
    this.modal.set('notice');
  }

  openNoticeEdit(notice: SectionNotice): void {
    this.editingNotice.set(notice);
    this.formError.set(null);
    this.modal.set('notice');
  }

  submitNotice(value: NoticeFormValue): void {
    const week = this.targetWeek();
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingNotice()
      ? this.noticesApi.update(this.editingNotice()!.id, value.content)
      : this.noticesApi.create(value.sectionIds, week!.id, value.content);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSectionsAndNotices();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  deleteNotice(n: SectionNotice): void {
    this.noticesApi.delete(n.id).subscribe({
      next: () => this.loadSectionsAndNotices(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  closeModal(): void {
    this.modal.set(null);
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
