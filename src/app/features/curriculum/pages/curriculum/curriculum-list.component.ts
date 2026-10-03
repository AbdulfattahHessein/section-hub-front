import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { Component, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { TermType } from '../../../academic/models/academic.models';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import {
  CurriculumWeek,
  ResourceType,
  SectionNotice,
  TargetAudience,
  WeekResource,
} from '../../models/curriculum.models';
import { CurriculumResourcesService } from '../../services/curriculum-resources.service';
import { CurriculumWeeksService } from '../../services/curriculum-weeks.service';
import { SectionNoticesService } from '../../services/section-notices.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';

type ModalKind =
  | null
  | 'week'
  | 'resource'
  | 'notice';

@Component({
  selector: 'app-curriculum-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, LocalizedDatePipe, DynamicValidatorMessage, HasPermissionDirective],
  templateUrl: './curriculum-list.component.html',
  styleUrl: './curriculum-list.component.css',
})
export class CurriculumListComponent {
  private readonly weeksApi = inject(CurriculumWeeksService);
  private readonly resourcesApi = inject(CurriculumResourcesService);
  private readonly noticesApi = inject(SectionNoticesService);
  private readonly academic = inject(AcademicContextService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  readonly P = AppPermissions;

  readonly resourceTypes = [ResourceType.Pdf, ResourceType.Slides, ResourceType.Video, ResourceType.Link, ResourceType.Other];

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
  readonly pendingDeleteId = signal<string | null>(null);

  readonly weekForm = new FormGroup({
    courseOfferingId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    weekNumber: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    objectives: new FormControl<string>('', { nonNullable: true }),
  });

  readonly resourceForm = new FormGroup({
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    resourceType: new FormControl<ResourceType>(ResourceType.Pdf, { nonNullable: true }),
    url: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
    targetAudience: new FormControl<TargetAudience>(TargetAudience.All, { nonNullable: true }),
  });

  readonly noticeForm = new FormGroup({
    sectionIds: new FormControl<string[]>([], {
      nonNullable: true,
      validators: [Validators.required],
    }),
    content: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
  });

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

  resourceTypeKey(t: ResourceType): string {
    switch (t) {
      case ResourceType.Pdf: return 'curriculum.pdf';
      case ResourceType.Slides: return 'curriculum.slides';
      case ResourceType.Video: return 'curriculum.video';
      case ResourceType.Link: return 'curriculum.link';
      case ResourceType.Other: return 'curriculum.other';
    }
  }

  audienceKey(a: TargetAudience): string {
    return a === TargetAudience.All ? 'curriculum.forAll' : 'curriculum.instructorsOnly';
  }

  offeringLabel(o: OfferingOption): string {
    const term =
      o.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : o.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${o.courseCode} ${o.courseTitle} — ${o.academicYearName} (${term})`;
  }

  weekNotices(weekId: string): SectionNotice[] {
    return this.notices().filter((n) => n.curriculumWeekId === weekId);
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

  // ---------- weeks ----------
  openWeekCreate(): void {
    if (!this.filterOfferingId()) return;
    this.editingWeek.set(null);
    const next = Math.max(0, ...this.weeks().map((w) => w.weekNumber)) + 1;
    this.weekForm.reset({ courseOfferingId: this.filterOfferingId(), weekNumber: next, title: '', objectives: '' });
    this.weekForm.controls.courseOfferingId.disable();
    this.formError.set(null);
    this.modal.set('week');
  }

  openWeekEdit(row: CurriculumWeek): void {
    this.editingWeek.set(row);
    this.weekForm.reset({
      courseOfferingId: row.courseOfferingId,
      weekNumber: row.weekNumber,
      title: row.title,
      objectives: row.objectives ?? '',
    });
    this.weekForm.controls.courseOfferingId.disable();
    this.formError.set(null);
    this.modal.set('week');
  }

  submitWeek(): void {
    if (this.weekForm.invalid || this.saving()) {
      this.weekForm.markAllAsTouched();
      return;
    }
    const v = this.weekForm.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingWeek()
      ? this.weeksApi.update(this.editingWeek()!.id, Number(v.weekNumber), v.title.trim(), v.objectives.trim() || null)
      : this.weeksApi.create({
          courseOfferingId: v.courseOfferingId,
          weekNumber: Number(v.weekNumber),
          title: v.title.trim(),
          objectives: v.objectives.trim() || null,
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.weekForm.controls.courseOfferingId.enable();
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
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.weeksApi.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  // ---------- resources ----------
  openResourceCreate(week: CurriculumWeek): void {
    this.targetWeek.set(week);
    this.editingResource.set(null);
    this.resourceForm.reset({ title: '', resourceType: ResourceType.Pdf, url: '', targetAudience: TargetAudience.All });
    this.formError.set(null);
    this.modal.set('resource');
  }

  openResourceEdit(week: CurriculumWeek, res: WeekResource): void {
    this.targetWeek.set(week);
    this.editingResource.set(res);
    this.resourceForm.reset({
      title: res.title,
      resourceType: res.resourceType,
      url: res.url,
      targetAudience: res.targetAudience,
    });
    this.formError.set(null);
    this.modal.set('resource');
  }

  submitResource(): void {
    const week = this.targetWeek();
    if (!week || this.resourceForm.invalid || this.saving()) {
      this.resourceForm.markAllAsTouched();
      return;
    }
    const v = this.resourceForm.getRawValue();
    const payload = {
      title: v.title.trim(),
      resourceType: v.resourceType,
      url: v.url.trim(),
      targetAudience: v.targetAudience,
    };
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingResource()
      ? this.resourcesApi.update(this.editingResource()!.id, payload)
      : this.resourcesApi.create({ ...payload, curriculumWeekId: week.id });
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
    if (this.pendingDeleteId() !== res.id) {
      this.pendingDeleteId.set(res.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.resourcesApi.delete(res.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  // ---------- notices ----------
  openNoticeCreate(week: CurriculumWeek): void {
    this.targetWeek.set(week);
    this.editingNotice.set(null);
    this.noticeForm.reset({ sectionIds: [], content: '' });
    this.noticeForm.controls.sectionIds.enable();
    this.formError.set(null);
    this.modal.set('notice');
  }

  openNoticeEdit(notice: SectionNotice): void {
    this.editingNotice.set(notice);
    this.noticeForm.reset({ sectionIds: [notice.sectionId], content: notice.content });
    this.noticeForm.controls.sectionIds.disable();
    this.formError.set(null);
    this.modal.set('notice');
  }

  submitNotice(): void {
    const week = this.targetWeek();
    if (this.noticeForm.invalid || this.saving()) {
      this.noticeForm.markAllAsTouched();
      return;
    }
    const v = this.noticeForm.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingNotice()
      ? this.noticesApi.update(this.editingNotice()!.id, v.content.trim())
      : this.noticesApi.create(v.sectionIds, week!.id, v.content.trim());
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.noticeForm.controls.sectionIds.enable();
        this.loadSectionsAndNotices();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  deleteNotice(n: SectionNotice): void {
    if (this.pendingDeleteId() !== n.id) {
      this.pendingDeleteId.set(n.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.noticesApi.delete(n.id).subscribe({
      next: () => this.loadSectionsAndNotices(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  closeModal(): void {
    this.modal.set(null);
    this.weekForm.controls.courseOfferingId.enable();
    this.noticeForm.controls.sectionIds.enable();
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}

