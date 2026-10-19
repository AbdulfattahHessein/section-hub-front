// Shared enum: the display pipes read it too, so it cannot live here.
import { AssessmentCategory } from '../../../shared/models/grading.enums';

export interface AssessmentItem {
  id: string;
  courseOfferingId: string;
  curriculumWeekId?: string | null;
  weekNumber?: number | null;
  title: string;
  category: AssessmentCategory;
  maxScore: number;
}

export interface AssessmentPayload {
  courseOfferingId: string;
  curriculumWeekId?: string | null;
  title: string;
  category: AssessmentCategory;
  maxScore: number;
}

export interface GradebookItem {
  id: string;
  title: string;
  maxScore: number;
}

export interface GradebookRow {
  studentId: string;
  name: string;
  universityCode?: string | null;
  scores: Record<string, number | null>;
  bonusTotal: number;
  rawTotal: number;
  cappedTotal: number;
}

export interface Gradebook {
  yearWorkMaxScore: number;
  items: GradebookItem[];
  rows: GradebookRow[];
}

export interface TranscriptGrade {
  assessmentItemId: string;
  title: string;
  maxScore: number;
  score?: number | null;
  notes?: string | null;
}

export interface TranscriptBonus {
  id: string;
  points: number;
  reason: string;
  awardedAt: string;
}

export interface Transcript {
  studentId: string;
  yearWorkMaxScore: number;
  grades: TranscriptGrade[];
  bonuses: TranscriptBonus[];
  gradesTotal: number;
  bonusTotal: number;
  rawTotal: number;
  cappedTotal: number;
  isCapped: boolean;
}
