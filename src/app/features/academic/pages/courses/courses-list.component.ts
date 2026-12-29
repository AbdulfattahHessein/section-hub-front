import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map, type Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { CourseCardsComponent } from '../../components/course-cards/course-cards.component';
import {
  CourseFormModalComponent,
  CourseFormValue,
} from '../../components/course-form-modal/course-form-modal.component';
import { CourseTableComponent } from '../../components/course-table/course-table.component';
import { Course } from '../../models/academic.models';
import { CoursesService } from '../../services/courses.service';

type CourseView = 'table' | 'cards';

/**
 * Courses screen. The catalog is global (not scoped to a year), so this page
 * follows the roles pattern: a search box, the client-side page, the form
 * dialog and the delete confirmation.
 */
@Component({
  selector: 'app-courses-list',

  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    ButtonDirective,
    ConfirmDialog,
    IconField,
    InputIcon,
    InputText,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    CourseTableComponent,
    CourseCardsComponent,
    CourseFormModalComponent,
  ],
  templateUrl: './courses-list.component.html',
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local.
  providers: [ConfirmationService],
})
export class CoursesListComponent {
  private readonly api = inject(CoursesService);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly P = AppPermissions;

  readonly items = signal<Course[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly showModal = signal(false);
  readonly editing = signal<Course | null>(null);
  readonly saving = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<CourseView | null>(null);
  readonly view = computed<CourseView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as CourseView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as CourseView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly filtersActive = computed(() => !!this.search().trim());

  /** The list is not paged by the API, so one page is a slice of the rows. */
  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.items().slice(start, start + this.pageSize());
  });

  constructor() {
    effect(() => {
      this.search();
      untracked(() => {
        this.page.set(1);
        this.load();
      });
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(this.search() || undefined).subscribe({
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

  clearFilters() {
    this.search.set('');
  }

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
  }

  /** Exports every course that matches the current search, not just this page. */
  exportCsv() {
    const headers = [
      'academic.code',
      'academic.courseTitle',
      'academic.department',
      'academic.level',
      'academic.offeringsCount',
    ].map((key) => this.translate.instant(key));

    this.csv.download(
      'academic-courses',
      headers,
      this.items().map((row) => [
        row.code,
        row.title,
        row.department,
        row.academicLevel,
        row.offeringsCount,
      ]),
    );
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Course) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: CourseFormValue) {
    if (this.saving()) return;
    const payload = {
      code: value.code.trim(),
      title: value.title.trim(),
      department: value.department.trim(),
      academicLevel: Number(value.academicLevel),
    };
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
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

  askDelete(row: Course) {
    this.confirmation.confirm({
      header: this.translate.instant('academic.deleteTitle'),
      message: this.translate.instant('academic.deleteOne', {
        name: `${row.code} — ${row.title}`,
      }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.runDelete(row),
    });
  }

  private runDelete(row: Course) {
    this.api.delete(row.id).subscribe({ next: () => this.load() });
  }
}
