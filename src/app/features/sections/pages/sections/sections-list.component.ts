import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  PersonOption as LookupPerson,
  LookupService,
  OfferingOption,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { SectionCardsComponent } from '../../components/section-cards/section-cards.component';
import {
  SectionFormModalComponent,
  SectionFormValue,
} from '../../components/section-form-modal/section-form-modal.component';
import { SectionStaffModalComponent } from '../../components/section-staff-modal/section-staff-modal.component';
import { SectionTableComponent } from '../../components/section-table/section-table.component';
import { Section, SectionStats } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

@Component({
  selector: 'app-sections-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    SelectComponent,
    StatCardComponent,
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
  readonly filterOfferingId = signal<string | null>(null);
  readonly stats = signal<SectionStats | null>(null);
  readonly statsLoading = signal(false);
  readonly showModal = signal(false);
  readonly editing = signal<Section | null>(null);
  readonly saving = signal(false);

  readonly showStaffModal = signal(false);
  readonly staffTarget = signal<Section | null>(null);

  readonly openMenuId = signal<string | null>(null);

  @HostListener('document:click')
  closeMenu() {
    this.openMenuId.set(null);
  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape() {
    this.openMenuId.set(null);
  }

  toggleMenu(id: string) {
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
          this.loadStats();
        },
      });
    });
  }

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} ${o.courseTitle}` })),
  );

  load() {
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

  /** نسبة الإشغال = المسكنون من السعة الكلية. */
  fillRate() {
    const s = this.stats();
    if (!s || !s.capacity) return '0%';
    return `${Math.round((s.enrolled / s.capacity) * 100)}%`;
  }

  /** العدّادات على مستوى المقرر/الترم المختار — بتتحدث معهما. */
  loadStats() {
    this.statsLoading.set(true);
    const termId = this.academic.termId() || undefined;
    this.api.stats(this.filterOfferingId() || undefined, termId).subscribe({
      next: (s) => {
        this.stats.set(s);
        this.statsLoading.set(false);
      },
      error: () => {
        this.statsLoading.set(false);
      },
    });
  }

  /** إعادة تحميل القائمة والعدّادات (بعد إنشاء/تعديل/حذف سكشن). */
  private refresh() {
    this.load();
    this.loadStats();
  }

  onFilterOffering() {
    this.load();
    this.loadStats();
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Section) {
    this.openMenuId.set(null);
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: SectionFormValue) {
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
        this.refresh();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  delete(row: Section) {
    this.openMenuId.set(null);
    this.api.delete(row.id).subscribe({
      next: () => this.refresh(),
    });
  }

  openStaff(row: Section) {
    this.openMenuId.set(null);
    this.staffTarget.set(row);
    this.showStaffModal.set(true);
  }
}
