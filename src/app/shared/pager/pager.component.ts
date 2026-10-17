import { Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-pager',

  imports: [TranslatePipe],
  templateUrl: './pager.component.html',
})
export class PagerComponent {
  readonly totalCount = input.required<number>();
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();

  /** لو متوفر بيظهر دروبداون حجم الصفحة (10/20/50) — اختياري للصفحات القديمة. */
  readonly pageSize = input<number | null>(null);
  readonly pageSizeOptions = input<readonly number[]>([10, 20, 50]);

  readonly prev = output<void>();
  readonly next = output<void>();
  readonly goTo = output<number>();
  readonly pageSizeChange = output<number>();

  /** أرقام الصفحات مع "…" بالمرايا لما يزيدوا عن 7 — عشان الشريط يتظبّط. */
  readonly pageNumbers = computed<(number | '…')[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const wanted = [1, total, current - 1, current, current + 1].filter(
      (p) => p >= 1 && p <= total,
    );
    const out: (number | '…')[] = [];
    let last = 0;
    for (const p of [...new Set(wanted)].sort((a, b) => a - b)) {
      if (p - last > 1) out.push('…');
      out.push(p);
      last = p;
    }
    return out;
  });

  onSizeChange(e: Event) {
    const size = Number((e.target as HTMLSelectElement).value);
    if (size !== this.pageSize()) this.pageSizeChange.emit(size);
  }
}
