// Shared enum: the app shell's term picker and the display pipes read it too, so it
// cannot live here.
import { TermType } from '../../../shared/models/academic.enums';

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isArchived: boolean;
  termsCount: number;
}

export interface AcademicYearPayload {
  name: string;
  startDate: string;
  endDate: string;
}

export interface AcademicYearStats {
  total: number;
  activeCount: number;
  archivedCount: number;
}

export interface Term {
  id: string;
  academicYearId: string;
  academicYearName: string;
  termType: TermType;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  offeringsCount: number;
  /** Weeks generated from the term's own dates. */
  totalWeeks?: number;
  /** Weeks that count toward the absence denominator. */
  teachingWeeks?: number;
}

/** One week of a term, with the type that decides whether it counts as a teaching week. */
export interface TermWeek {
  weekNumber: number;
  startDate: string;
  endDate: string;
  type: TermWeekType;
  isTeaching: boolean;
}

/** Mirrors Domain/Modules/Academic/TermWeekType. */
export enum TermWeekType {
  Teaching = 1,
  PracticalExam = 2,
  TheoryExam = 3,
  Holiday = 4,
  Review = 5,
}

export interface TermPayload {
  academicYearId: string;
  termType: TermType;
  startDate: string;
  endDate: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: string;
  academicLevel: number;
  offeringsCount: number;
}

export interface CoursePayload {
  code: string;
  title: string;
  department: string;
  academicLevel: number;
}

export interface Offering {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  termId: string;
  termType: TermType;
  academicYearName: string;
  leadInstructorId: string;
  leadInstructorName: string;
  yearWorkMaxScore: number;
}

export interface OfferingPayload {
  courseId: string;
  termId: string;
  leadInstructorId: string;
  yearWorkMaxScore: number;
}

export interface InstructorOption {
  id: string;
  name: string;
  email: string;
}
