import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AppPermissions } from '../../../../core/auth/permissions';
import { LookupService, OfferingOption } from '../../../../core/lookup/lookup.service';
import { SelectComponent } from '../../../../shared/select/select.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { LoadCardsComponent } from '../../components/load-cards/load-cards.component';
import { LoadTableComponent } from '../../components/load-table/load-table.component';
import { TeachingLoadRow } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

@Component({
  selector: 'app-teaching-load',

  imports: [TranslatePipe, ViewSwitchComponent, SelectComponent, LoadTableComponent, LoadCardsComponent],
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
  readonly filterOfferingId = signal<string | null>(null);

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} — ${o.courseTitle}` })),
  );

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
        },
      });
    });
    effect(() => {
      this.filterOfferingId();
      this.academic.termId();
      untracked(() => this.load());
    });
  }

  load() {
    this.loading.set(true);
    this.api
      .teachingLoad(this.academic.termId() || undefined, this.filterOfferingId() || undefined)
      .subscribe({
        next: (rows) => {
          this.rows.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
        },
      });
  }
}
