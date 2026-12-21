/** Mirrors Domain/Modules/Swaps status enums and the API responses. */

export enum SwapRequestStatus {
  Pending = 1,
  InProposal = 2,
  Fulfilled = 3,
  Cancelled = 4,
  Rejected = 5,
  Expired = 6,
}

export enum SwapProposalStatus {
  AwaitingStudents = 1,
  AwaitingAdmin = 2,
  Executed = 3,
  Rejected = 4,
  Cancelled = 5,
  Expired = 6,
}

export enum SwapParticipantResponse {
  Pending = 1,
  Confirmed = 2,
  Rejected = 3,
}

export interface SwapRequestRow {
  id: string;
  courseCode: string;
  courseTitle: string;
  fromSectionId: string;
  fromSectionNumber: string;
  toSectionId: string;
  toSectionNumber: string;
  status: SwapRequestStatus;
  proposalId?: string | null;
  createdAt: string;
  expiresAt: string;
  /** 1 = oldest waiting request of the offering; null when not waiting. */
  priorityRank?: number | null;
  /** How many requests are waiting in the same offering. */
  priorityTotal?: number | null;
}

export interface SwapSectionOption {
  sectionId: string;
  sectionNumber: string;
  enrolled: number;
  maxCapacity: number;
  /** The section's earliest weekly slot, when it has one. */
  dayOfWeek?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  venueName?: string | null;
}

/** One of my sections plus the siblings I could ask to move to. */
export interface SwapOption {
  sectionId: string;
  sectionNumber: string;
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  otherSections: SwapSectionOption[];
}

export interface SwapParticipant {
  studentId: string;
  studentName: string;
  universityCode?: string;
  fromSectionNumber: string;
  toSectionNumber: string;
  response: SwapParticipantResponse;
}

export interface SwapProposalRow {
  id: string;
  status: SwapProposalStatus;
  courseCode: string;
  courseTitle: string;
  createdAt: string;
  expiresAt: string;
  myResponse: SwapParticipantResponse;
  participants: SwapParticipant[];
}

export interface SwapQueueRow {
  id: string;
  status: SwapProposalStatus;
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  createdAt: string;
  expiresAt: string;
  participantCount: number;
  confirmedCount: number;
  participants: SwapParticipant[];
}
