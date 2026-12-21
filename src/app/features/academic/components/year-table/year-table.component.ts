import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Table, TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AcademicYear } from '../../models/academic.models';
import { YearActionsMenuComponent } from '../year-actions-menu/year-actions-menu.component';

/** The exported row adds the rendered status label on top of the raw year. */
type YearExportRow = AcademicYear & { status: string };

@Component({
  selector: 'app-year-table',

  imports: [TranslatePipe, TableModule, Tag, LocalizedDatePipe, YearActionsMenuComponent],
  templateUrl: './year-table.component.html',
})
export class YearTableComponent {
  private readonly translate = inject(TranslateService);

  /** Headers are built with `instant`, so they are rebuilt when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly years = input.required<AcademicYear[]>();
  /** Every year matching the filters; the table itself only renders one page. */
  readonly exportRows = input<AcademicYear[]>([]);

  readonly edit = output<AcademicYear>();
  readonly setActive = output<AcademicYear>();
  readonly toggleArchive = output<AcademicYear>();

  private readonly table = viewChild.required<Table>('yearsTable');

  /** Column metadata drives the table's built-in CSV export, not the rendering. */
  protected readonly columns = computed(() => {
    this.langChanged();
    return [
      { field: 'name', header: this.translate.instant('academic.name') },
      { field: 'startDate', header: this.translate.instant('academic.startDate') },
      { field: 'endDate', header: this.translate.instant('academic.endDate') },
      { field: 'status', header: this.translate.instant('academic.status') },
      { field: 'termsCount', header: this.translate.instant('academic.termsCount') },
    ];
  });

  protected readonly exportFilename = `academic-years-${new Date().toISOString().slice(0, 10)}`;

  /** Keeps dates in the same `yyyy-mm-dd` shape the table shows instead of ISO timestamps. */
  protected readonly formatExportCell = ({ data, field }: { data: unknown; field: string }) =>
    field === 'startDate' || field === 'endDate' ? String(data).slice(0, 10) : String(data);

  /** Exports through the table's built-in CSV writer, over every filtered row. */
  exportCsv() {
    const rows = this.exportRows().map<YearExportRow>((row) => ({
      ...row,
      status: row.isActive
        ? this.translate.instant('academic.active')
        : row.isArchived
          ? this.translate.instant('academic.archived')
          : '',
    }));
    if (!rows.length) return;

    // The table only holds this page, so hand it the full list for the export only.
    const table = this.table();
    const paged = table.value;
    table.value = rows;
    table.exportCSV();
    table.value = paged;
  }
}
