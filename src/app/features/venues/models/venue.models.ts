export enum VenueType {
  Lab = 1,
  LectureHall = 2,
  Classroom = 3,
}

export interface LabDetails {
  computersCount?: number | null;
  hasProjector: boolean;
  hasInternet: boolean;
  notes?: string | null;
}

export interface Venue {
  id: string;
  name: string;
  venueType: VenueType;
  building?: string | null;
  floor?: string | null;
  capacity: number;
  labDetails?: LabDetails | null;
}

export interface VenuePayload {
  name: string;
  venueType: VenueType;
  building?: string | null;
  floor?: string | null;
  capacity: number;
  labDetails?: LabDetails | null;
}

export interface VenuesFilter {
  searchTerm?: string;
  venueType?: VenueType;
  minCapacity?: number;
  page?: number;
  pageSize?: number;
}

export interface VenueStats {
  total: number;
  labsCount: number;
  lectureHallsCount: number;
  classroomsCount: number;
}
