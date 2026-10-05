import { Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LookupService, OfferingOption } from '../../../../core/lookup/lookup.service';
import { TeachingLoadRow } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';
import { LoadTableComponent } from '../../components/load-table/load-table.component';
import { LoadCardsComponent } from '../../components/load-cards/load-cards.component';

@Component({
  selector: 'app-teaching-load',
  standalone: true,
  imports: [TranslatePipe, ViewSwitchComponent, LoadTableComponent, LoadCardsComponent],
  templateUrl: './teaching-load.component.html',
})
export class TeachingLoadComponent {
  private readonly api = inject(SectionsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly rows = signal<TeachingLoadRow[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterOfferingId = signal('');

  constructor() {
    // Offerings dropdown follows the global term; the report follows both.
    effect(() => {
      const termId = this.academic.termId();
      this.lookup.offerings(termId ? { termId } : undefined).subscribe({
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

  onFilterOffering(value: string): void {
    this.filterOfferingId.set(value);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .teachingLoad(
        this.academic.termId() || undefined,
        this.filterOfferingId() || undefined,
      )
      .subscribe({
        next: (rows) => {
          this.rows.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(this.msg(err));
          this.loading.set(false);
        },
      });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
