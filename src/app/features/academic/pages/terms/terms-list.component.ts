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
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { TermType } from '../../../../shared/models/academic.enums';
import { TermCardsComponent } from '../../components/term-cards/term-cards.component';
import {
  TermFormModalComponent,
  TermFormValue,
} from '../../components/term-form-modal/term-form-modal.component';
import { TermWeeksModalComponent } from '../../components/term-weeks-modal/term-weeks-modal.component';
import { TermTableComponent } from '../../components/term-table/term-table.component';
import { Term } from '../../models/academic.models';
import { TermsService } from '../../services/terms.service';

type TermView = 'table' | 'cards';

/**
 * Terms screen. The list strictly follows the year picked in the shell, so it
 * owns no query of its own: just the client-side page, the form dialog and the
 * delete confirmation. The table and card children only render and report.
 */
@Component({
  selector: 'app-terms-list',

  imports: [LoadingPanelComponent, 
    TermWeeksModalComponent,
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
    TermTableComponent,
    TermCardsComponent,
    TermFormModalComponent,
  ],
  templateUrl: './terms-list.component.html',
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local.
  providers: [ConfirmationService],
})
export class TermsListComponent {
  private readonly api = inject(TermsService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly P = AppPermissions;

  readonly items = signal<Term[]>([]);
  readonly loading = signal(false);
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly showModal = signal(false);
  readonly editing = signal<Term | null>(null);
  /** The term whose weeks are open in the week-type dialog. */
  readonly weeksTerm = signal<Term | null>(null);
  readonly saving = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<TermView | null>(null);
  readonly view = computed<TermView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as TermView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as TermView,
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
    // The list strictly follows the global year.
    effect(() => {
      this.academic.yearId();
      untracked(() => {
        this.page.set(1);
        this.load();
      });
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(this.academic.yearId() || undefined).subscribe({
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

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Term) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: TermFormValue) {
    if (this.saving()) return;
    const dates = {
      termType: value.termType,
      startDate: new Date(value.startDate).toISOString(),
      endDate: new Date(value.endDate).toISOString(),
    };
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, dates)
      : this.api.create({ ...dates, academicYearId: value.academicYearId });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
        this.academic.reload();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  setCurrent(row: Term) {
    this.api.setCurrent(row.id).subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }

  askDelete(row: Term) {
    this.confirmation.confirm({
      header: this.translate.instant('academic.deleteTitle'),
      message: this.translate.instant('academic.deleteOne', { name: this.termLabel(row) }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.runDelete(row),
    });
  }

  private runDelete(row: Term) {
    this.api.delete(row.id).subscribe({
      next: () => {
        this.load();
        this.academic.reload();
      },
    });
  }

  /** Exports every term of the selected academic year. */
  exportCsv() {
    const headers = [
      'academic.termType',
      'academic.academicYear',
      'academic.startDate',
      'academic.endDate',
      'academic.status',
      'academic.offeringsCount',
    ].map((key) => this.translate.instant(key));

    this.csv.download(
      'academic-terms',
      headers,
      this.items().map((row) => [
        this.translate.instant(this.termTypeKey(row.termType)),
        row.academicYearName,
        row.startDate.slice(0, 10),
        row.endDate.slice(0, 10),
        row.isCurrent ? this.translate.instant('academic.current') : '',
        row.offeringsCount,
      ]),
    );
  }

  /** `2026/2027 — Fall`, used where a row needs a human-readable name. */
  private termLabel(row: Term): string {
    return `${row.academicYearName} — ${this.translate.instant(this.termTypeKey(row.termType))}`;
  }

  private termTypeKey(type: TermType) {
    return type === TermType.Fall
      ? 'academic.fall'
      : type === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }
}
