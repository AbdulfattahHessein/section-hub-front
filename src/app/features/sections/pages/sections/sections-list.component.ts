import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import {
  LookupService,
  OfferingOption,
  PersonOption as LookupPerson,
} from '../../../../core/lookup/lookup.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { Section } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';
import { SectionTableComponent } from '../../components/section-table/section-table.component';
import { SectionCardsComponent } from '../../components/section-cards/section-cards.component';
import {
  SectionFormModalComponent,
  SectionFormValue,
} from '../../components/section-form-modal/section-form-modal.component';
import { SectionStaffModalComponent } from '../../components/section-staff-modal/section-staff-modal.component';

@Component({
  selector: 'app-sections-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    SectionTableComponent,
    SectionCardsComponent,
    SectionFormModalComponent,
    SectionStaffModalComponent,
  ],
  templateUrl: './sections-list.component.html',
})
export class SectionsListComponent {
  private readonly api = inject(SectionsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Section[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly tas = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterOfferingId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Section | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly showStaffModal = signal(false);
  readonly staffTarget = signal<Section | null>(null);

  constructor() {
    this.lookup.people({ canTeach: true }).subscribe({ next: (t) => this.tas.set(t) });
    // Offerings dropdown follows the global term; stale selection resets.
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
          }
          this.load();
        },
      });
    });
  }

  offeringLabel(o: OfferingOption): string {
    return `${o.courseCode} ${o.courseTitle}`;
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const termId = this.academic.termId() || undefined;
    this.api.list(this.filterOfferingId() || undefined, termId).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  onFilterOffering(value: string): void {
    this.filterOfferingId.set(value);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Section): void {
    this.editing.set(row);
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: SectionFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, value.sectionNumber.trim(), Number(value.maxCapacity))
      : this.api.create({
          courseOfferingId: value.courseOfferingId,
          sectionNumber: value.sectionNumber.trim(),
          maxCapacity: Number(value.maxCapacity),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Section): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  openStaff(row: Section): void {
    this.staffTarget.set(row);
    this.showStaffModal.set(true);
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
