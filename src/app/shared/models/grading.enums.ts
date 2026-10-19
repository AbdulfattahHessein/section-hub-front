/**
 * Mirrors Domain/Modules/Grading AssessmentCategory.
 *
 * Lives here because the shared assessment-category pipe labels it wherever an
 * assessment is shown, not only inside the grading feature.
 */
export enum AssessmentCategory {
  Quiz = 1,
  LabTask = 2,
  Project = 3,
  Oral = 4,
}
