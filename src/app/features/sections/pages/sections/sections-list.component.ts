import { Component, HostListener, effect, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  PersonOption as LookupPerson,
  LookupService,
  OfferingOption,
} from '../../../../core/lookup/lookup.service';
import { UserType } from '../../../../core/auth/user-type';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { SectionCardsComponent } from '../../components/section-cards/section-cards.component';
import {
  SectionFormModalComponent,
  SectionFormValue,
} from '../../components/section-form-modal/section-form-modal.component';
import { SectionStaffModalComponent } from '../../components/section-staff-modal/section-staff-modal.component';
import { SectionTableComponent } from '../../components/section-table/section-table.component';
import { Section } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

@Component({
  selector: 'app-sections-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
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
  readonly filterOfferingId = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Section | null>(null);
  readonly saving = signal(false);

  readonly showStaffModal = signal(false);
  readonly staffTarget = signal<Section | null>(null);

  readonly openMenuId = signal<string | null>(null);

  @HostListener('document:click')
  closeMenu(): void {
    this.openMenuId.set(null);
  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape(): void {
    this.openMenuId.set(null);
  }

  toggleMenu(id: string): void {
    this.openMenuId.update((v) => (v === id ? null : id));
  }

  constructor() {
    this.lookup
      .people({ userType: UserType.TeachingAssistant })
      .subscribe({ next: (t) => this.tas.set(t) });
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
    const termId = this.academic.termId() || undefined;
    this.api.list(this.filterOfferingId() || undefined, termId).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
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
    this.showModal.set(true);
  }

  openEdit(row: Section): void {
    this.openMenuId.set(null);
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: SectionFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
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
        this.saving.set(false);
      },
    });
  }

  delete(row: Section): void {
    this.openMenuId.set(null);
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
    });
  }

  openStaff(row: Section): void {
    this.openMenuId.set(null);
    this.staffTarget.set(row);
    this.showStaffModal.set(true);
  }
}
