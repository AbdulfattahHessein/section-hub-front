import { Pipe } from '@angular/core';
import { AssessmentCategory } from '../../features/grading/models/grading.models';

/**
 * Maps AssessmentCategory to its translation key.
 * Usage: {{ row.category | assessmentCategory | translate }}
 */
@Pipe({ name: 'assessmentCategory', standalone: true })
export class AssessmentCategoryPipe {
  transform(value: AssessmentCategory | null | undefined): string {
    switch (value) {
      case AssessmentCategory.Quiz:
        return 'grading.quiz';
      case AssessmentCategory.LabTask:
        return 'grading.labTask';
      case AssessmentCategory.Project:
        return 'grading.project';
      case AssessmentCategory.Oral:
        return 'grading.oral';
      default:
        return 'grading.quiz';
    }
  }
}
