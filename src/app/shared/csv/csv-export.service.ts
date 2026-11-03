import { DOCUMENT } from '@angular/common';
import { Service, inject } from '@angular/core';

export type CsvCell = string | number | boolean | null | undefined;

/**
 * Builds a CSV file from already-fetched rows and downloads it.
 *
 * The BOM keeps Arabic readable when Excel opens the file, and every cell is
 * quoted so commas or newlines inside labels survive. Each screen decides what
 * its columns are; this service only owns the file plumbing.
 */
@Service()
export class CsvExportService {
  private readonly doc = inject(DOCUMENT);

  download(
    fileName: string,
    headers: readonly string[],
    rows: readonly (readonly CsvCell[])[],
  ): void {
    const lines = [headers, ...rows].map((line) =>
      line.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','),
    );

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
