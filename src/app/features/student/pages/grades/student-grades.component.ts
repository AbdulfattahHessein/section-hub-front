import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tag } from '@openng/optimus-ui/tag';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { MeService, MyCourseGrades } from '../../services/me.service';

/**
 * The student's own grades, course by course.
 *
 * One call answers the whole page: /api/me/grades is scoped to the signed-in student by the API's
 * own policy, so there is no sheet to narrow and no classmate's row to filter out here.
 */
@Component({
  selector: 'app-student-grades',
  imports: [LoadingPanelComponent, TranslatePipe, Skeleton, Tag],
  templateUrl: './student-grades.component.html',
})
export class StudentGradesComponent {
  private readonly api = inject(MeService);
  private readonly academic = inject(AcademicContextService);

  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly grades = signal<MyCourseGrades[]>([]);

  readonly total = computed(() =>
    this.grades().reduce(
      (sum, g) => ({ score: sum.score + g.cappedTotal, max: sum.max + g.yearWorkMaxScore }),
      { score: 0, max: 0 },
    ),
  );

  constructor() {
    effect(() => {
      this.academic.termId();
      untracked(() => this.load());
    });
  }

  load() {
    this.loading.set(true);
    this.failed.set(false);
    this.api.grades().subscribe({
      next: (rows) => {
        this.grades.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.grades.set([]);
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
