export enum ResourceType {
  Pdf = 1,
  Slides = 2,
  Video = 3,
  Link = 4,
  Other = 5,
}

export enum TargetAudience {
  All = 1,
  InstructorsOnly = 2,
}

export interface WeekResource {
  id: string;
  title: string;
  resourceType: ResourceType;
  url: string;
  targetAudience: TargetAudience;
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

export interface ResourcePayload {
  curriculumWeekId: string;
  title: string;
  resourceType: ResourceType;
  url: string;
  targetAudience: TargetAudience;
}

export interface SectionNotice {
  id: string;
  sectionId: string;
  sectionNumber: string;
  curriculumWeekId: string;
  weekNumber: number;
  tA_Id: string;
  tA_Name: string;
  content: string;
  createdAt: string;
}
