// Shared enum: the display pipes read it too, so it cannot live here.
import { ResourceType } from '../../../shared/models/curriculum.enums';

export interface WeekResource {
  id: string;
  curriculumWeekId: string;
  title: string;
  resourceType: ResourceType;
  url: string;
  isPublic: boolean;
}

export interface CurriculumWeek {
  id: string;
  courseOfferingId: string;
  weekNumber: number;
  title: string;
  objectives?: string | null;
  isPublished: boolean;
  resources: WeekResource[];
}

/** One week of the term, whether or not anything has been written for it. */
export interface SheetWeek {
  number: number;
  range: string;
  /** A holiday or exam week still keeps its number; it just does not hold content. */
  isTeaching: boolean;
  isCurrent: boolean;
  hasContent: boolean;
  /** The week's topic, so the term strip says what the week is about. */
  title: string | null;
}

export interface WeekPayload {
  courseOfferingId: string;
  weekNumber: number;
  title: string;
  objectives?: string | null;
}

export interface CurriculumStats {
  total: number;
  publishedCount: number;
  draftCount: number;
}

export interface ResourcePayload {
  curriculumWeekId: string;
  title: string;
  resourceType: ResourceType;
  url: string;
  isPublic: boolean;
}

export interface SectionNotice {
  id: string;
  sectionId: string;
  sectionNumber: string;
  /** Null for a general section announcement not tied to a week. */
  curriculumWeekId: string | null;
  /** Null for a general section announcement not tied to a week. */
  weekNumber: number | null;
  tA_Id: string;
  tA_Name: string;
  content: string;
  createdAt: string;
}
