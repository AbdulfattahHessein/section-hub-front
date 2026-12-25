/** One recorded change to a grade, as the audit endpoint resolves it for a reader. */
export interface GradeChangeRow {
  at: string;
  gradeRecordId: string;
  studentName: string;
  universityCode: string | null;
  itemTitle: string;
  oldScore: number | null;
  newScore: number | null;
  changedBy: string;
  action: string;
  reason: string | null;
}

export interface GradeChangeActor {
  id: string;
  name: string;
}

export interface GradeChangePage {
  rows: GradeChangeRow[];
  total: number;
  page: number;
  pageSize: number;
  actors: GradeChangeActor[];
}
