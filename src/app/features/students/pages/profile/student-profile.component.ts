import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { StudentProfile } from '../../models/student-profile.models';
import { StudentProfileService } from '../../services/student-profile.service';
import { ProfileStatsComponent } from '../../components/profile-stats/profile-stats.component';
import { ProfileSectionsTableComponent } from '../../components/profile-sections-table/profile-sections-table.component';
import { ProfileSectionsCardsComponent } from '../../components/profile-sections-cards/profile-sections-cards.component';
import { ProfileScheduleDayComponent } from '../../components/profile-schedule-day/profile-schedule-day.component';
import { ProfileHistoryTableComponent } from '../../components/profile-history-table/profile-history-table.component';
import { ProfileHistoryCardsComponent } from '../../components/profile-history-cards/profile-history-cards.component';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [
    TranslatePipe,
    ViewSwitchComponent,
    ProfileStatsComponent,
    ProfileSectionsTableComponent,
    ProfileSectionsCardsComponent,
    ProfileScheduleDayComponent,
    ProfileHistoryTableComponent,
    ProfileHistoryCardsComponent,
  ],
  templateUrl: './student-profile.component.html',
})
export class StudentProfileComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(StudentProfileService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');

  readonly profile = signal<StudentProfile | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private lastKey = '';

  readonly scheduleDays = computed(() => {
    const groups = new Map<string, NonNullable<StudentProfile>['schedule']>();
    for (const s of this.profile()?.schedule ?? []) {
      const list = groups.get(s.date);
      if (list) list.push(s);
      else groups.set(s.date, [s]);
    }
    return [...groups.entries()];
  });

  constructor() {
    this.route.paramMap.subscribe((p) => {
      const id = p.get('studentId');
      if (id) this.load(id);
      else {
        this.profile.set(null);
        this.error.set(null);
      }
    });
    effect(() => {
      this.academic.termId();
      const id = this.route.snapshot.paramMap.get('studentId');
      if (id) this.load(id);
    });
  }

  load(id: string): void {
    const term = this.academic.termId() || '';
    const key = `${id}|${term}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.loading.set(true);
    this.error.set(null);
    this.api.get(id, this.academic.termId() || undefined).subscribe({
      next: (p) => {
        this.profile.set(p);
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



