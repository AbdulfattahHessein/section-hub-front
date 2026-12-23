import { DOCUMENT } from '@angular/common';
import { Service, inject } from '@angular/core';

export type CsvCell = string | number | boolean | null | undefined;

/**
 * One CSV cell, quoted and defused.
 *
 * Quoting keeps commas and newlines intact, but Excel and Sheets still run a
 * cell that starts with `=`, `+`, `-`, `@` (or a tab/CR) as a formula - and
 * names, reasons and notes are user input. A leading apostrophe makes the cell
 * text, which is the standard mitigation.
 */
export function csvCell(value: CsvCell): string {
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;

  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Builds a CSV file from already-fetched rows and downloads it.
 *
 * The BOM keeps Arabic readable when Excel opens the file. Each screen decides
 * what its columns are; this service only owns the file plumbing.
 */
@Service()
export class CsvExportService {
  private readonly doc = inject(DOCUMENT);

  download(
    fileName: string,
    headers: readonly string[],
    rows: readonly (readonly CsvCell[])[],
  ): void {
    const lines = [headers, ...rows].map((line) => line.map(csvCell).join(','));

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = this.doc.createElement('a');
    anchor.href = url;
    anchor.download = `${fileName}-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
