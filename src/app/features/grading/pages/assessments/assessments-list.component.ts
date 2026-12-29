import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map, type Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { LookupService, OfferingOption, WeekOption } from '../../../../core/lookup/lookup.service';
import {
  LastOfferingKey,
  pickOffering,
  rememberOffering,
} from '../../../../shared/utils/last-offering';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { AssessmentCategory } from '../../../../shared/models/grading.enums';
import { TermType } from '../../../../shared/models/academic.enums';
import { ItemCardsComponent } from '../../components/item-cards/item-cards.component';
import {
  ItemFormModalComponent,
  ItemFormValue,
} from '../../components/item-form-modal/item-form-modal.component';
import { ItemTableComponent } from '../../components/item-table/item-table.component';
import { AssessmentItem } from '../../models/grading.models';
import { AssessmentsService } from '../../services/assessments.service';

type ItemsView = 'auto' | 'table' | 'cards';

@Component({
  selector: 'app-assessments-list',

  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Select,
    SelectButton,
    Skeleton,
    Tooltip,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ItemTableComponent,
    ItemCardsComponent,
    ItemFormModalComponent,
  ],
  templateUrl: './assessments-list.component.html',
})
export class AssessmentsListComponent {
  private readonly api = inject(AssessmentsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  readonly view = signal<ItemsView>('auto');
  readonly P = AppPermissions;

  readonly items = signal<AssessmentItem[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly weeks = signal<WeekOption[]>([]);
  readonly loading = signal(false);
  readonly filterOfferingId = signal<string | null>(null);
  readonly showModal = signal(false);
  readonly editing = signal<AssessmentItem | null>(null);
  readonly saving = signal(false);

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
        value: 'table' as ItemsView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as ItemsView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  constructor() {
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          // Open on the course this person used last (or their only course).
          if (!this.filterOfferingId()) {
            const remembered = pickOffering(o, LastOfferingKey.assessments);
            if (remembered) this.filterOfferingId.set(remembered);
          }
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
          }
        },
      });
    });
    effect(() => {
      this.filterOfferingId();
      untracked(() => this.load());
    });
  }

  /** A picked course is the one this person comes back to. */
  onOfferingChange(id: string | null) {
    this.filterOfferingId.set(id);
    rememberOffering(LastOfferingKey.assessments, id);
  }

  offeringLabel(o: OfferingOption) {
    const term =
      o.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : o.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${o.courseCode} ${o.courseTitle} — ${o.academicYearName} (${term})`;
  }

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: this.offeringLabel(o) })),
  );

  load() {
    this.loading.set(true);
    const oid = this.filterOfferingId() || undefined;
    this.api.list(oid).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
    if (oid) {
      this.lookup.weeks(oid).subscribe({ next: (w) => this.weeks.set(w) });
    } else {
      this.weeks.set([]);
    }
  }

  /** Exports the assessment items of the selected offering. */
  exportCsv() {
    const headers = [
      'grading.itemTitle',
      'grading.category',
      'sections.week',
      'grading.maxScore',
    ].map((key) => this.translate.instant(key));

    this.csv.download(
      'assessment-items',
      headers,
      this.items().map((row) => [
        row.title,
        this.translate.instant(this.categoryKey(row.category)),
        row.weekNumber ?? '',
        row.maxScore,
      ]),
    );
  }

  openCreate() {
    if (!this.filterOfferingId()) return;
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: AssessmentItem) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: ItemFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(
          this.editing()!.id,
          value.title,
          Number(value.maxScore),
          value.curriculumWeekId,
        )
      : this.api.create({
          courseOfferingId: value.courseOfferingId,
          curriculumWeekId: value.curriculumWeekId,
          title: value.title,
          category: value.category,
          maxScore: Number(value.maxScore),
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

  delete(row: AssessmentItem) {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
    });
  }

  private categoryKey(category: AssessmentCategory) {
    switch (category) {
      case AssessmentCategory.Quiz:
        return 'grading.quiz';
      case AssessmentCategory.LabTask:
        return 'grading.labTask';
      case AssessmentCategory.Project:
        return 'grading.project';
      case AssessmentCategory.Oral:
        return 'grading.oral';
    }
  }
}
