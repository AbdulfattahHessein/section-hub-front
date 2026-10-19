export enum ResourceType {
  Pdf = 1,
  Slides = 2,
  Video = 3,
  Link = 4,
  Other = 5,
}

export interface WeekResource {
  id: string;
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
