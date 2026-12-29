import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map, type Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import { TermType } from '../../../../shared/models/academic.enums';
import {
  CourseOption,
  PersonOption as LookupPerson,
  LookupService,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { OfferingCardsComponent } from '../../components/offering-cards/offering-cards.component';
import {
  OfferingFormModalComponent,
  OfferingFormValue,
} from '../../components/offering-form-modal/offering-form-modal.component';
import { OfferingScoreModalComponent } from '../../components/offering-score-modal/offering-score-modal.component';
import { OfferingTableComponent } from '../../components/offering-table/offering-table.component';
import { Offering } from '../../models/academic.models';
import { OfferingsService } from '../../services/offerings.service';

type OfferingView = 'table' | 'cards';

/**
 * Term-courses (offerings) screen. The list strictly follows the year + term
 * picked in the shell, so it owns no query of its own: just the client-side
 * page, the form and score dialogs, and the delete confirmation. The table and
 * card children only render and report.
 */
@Component({
  selector: 'app-offerings-list',

  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ButtonDirective,
    ConfirmDialog,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    OfferingTableComponent,
    OfferingCardsComponent,
    OfferingFormModalComponent,
    OfferingScoreModalComponent,
  ],
  templateUrl: './offerings-list.component.html',
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local.
  providers: [ConfirmationService],
})
export class OfferingsListComponent {
  private readonly api = inject(OfferingsService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);
  readonly academic = inject(AcademicContextService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly P = AppPermissions;

  readonly items = signal<Offering[]>([]);
  readonly courses = signal<CourseOption[]>([]);
  readonly terms = this.academic.yearTerms;
  readonly instructors = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly showModal = signal(false);
  readonly editing = signal<Offering | null>(null);
  readonly saving = signal(false);

  readonly showScoreModal = signal(false);
  readonly scoreTarget = signal<Offering | null>(null);
  readonly scoreSaving = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<OfferingView | null>(null);
  readonly view = computed<OfferingView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as OfferingView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as OfferingView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  /** The list is not paged by the API, so one page is a slice of the rows. */
  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.items().slice(start, start + this.pageSize());
  });

  constructor() {
    this.lookup.courses().subscribe({ next: (c) => this.courses.set(c) });
    this.lookup
      .people({ userType: UserType.Professor })
      .subscribe({ next: (i) => this.instructors.set(i) });

    // The list strictly follows the global year + term.
    effect(() => {
      this.academic.yearId();
      this.academic.termId();
      untracked(() => {
        this.page.set(1);
        this.load();
      });
    });
  }

  load() {
    this.loading.set(true);
    this.api
      .list({
        academicYearId: this.academic.yearId() || undefined,
        termId: this.academic.termId() || undefined,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          const maxPage = Math.max(1, Math.ceil(rows.length / this.pageSize()));
          if (this.page() > maxPage) this.page.set(maxPage);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
  }

  /** Exports the term-courses of the selected year and term. */
  exportCsv() {
    const headers = [
      'academic.course',
      'academic.term',
      'academic.instructor',
      'academic.maxScore',
    ].map((key) => this.translate.instant(key));

    this.csv.download(
      'academic-offerings',
      headers,
      this.items().map((row) => [
        this.offeringLabel(row),
        `${row.academicYearName} — ${this.translate.instant(this.termTypeKey(row.termType))}`,
        row.leadInstructorName,
        row.yearWorkMaxScore,
      ]),
    );
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Offering) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: OfferingFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, value.leadInstructorId, Number(value.yearWorkMaxScore))
      : this.api.create({
          courseId: value.courseId,
          termId: value.termId,
          leadInstructorId: value.leadInstructorId,
          yearWorkMaxScore: Number(value.yearWorkMaxScore),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  askDelete(row: Offering) {
    this.confirmation.confirm({
      header: this.translate.instant('academic.deleteTitle'),
      message: this.translate.instant('academic.deleteOne', { name: this.offeringLabel(row) }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.runDelete(row),
    });
  }

  private runDelete(row: Offering) {
    this.api.delete(row.id).subscribe({ next: () => this.load() });
  }

  openScore(row: Offering) {
    this.scoreTarget.set(row);
    this.showScoreModal.set(true);
  }

  closeScore() {
    this.showScoreModal.set(false);
  }

  saveScore(score: number) {
    const target = this.scoreTarget();
    if (!target || this.scoreSaving()) return;
    this.scoreSaving.set(true);
    this.api.updateScore(target.id, score).subscribe({
      next: () => {
        this.scoreSaving.set(false);
        this.showScoreModal.set(false);
        this.load();
      },
      error: () => {
        this.scoreSaving.set(false);
      },
    });
  }

  /** `CS101 — Introduction to Computing`, used where a row needs a readable name. */
  private offeringLabel(row: Offering): string {
    return `${row.courseCode} — ${row.courseTitle}`;
  }

  private termTypeKey(type: TermType) {
    return type === TermType.Fall
      ? 'academic.fall'
      : type === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }
}
