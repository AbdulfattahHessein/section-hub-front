import type { TimetableTimeFilter } from '../../services/timetable.service';

// Day labels follow System.DayOfWeek (Sunday = 0).
export const DAY_KEYS = [
  'days.sunday',
  'days.monday',
  'days.tuesday',
  'days.wednesday',
  'days.thursday',
  'days.friday',
  'days.saturday',
] as const;

export interface TimeFilterState {
  day: number | null;
  pointTime: string;
  startTime: string;
  endTime: string;
  date: string;
}

export function emptyTimeFilter(): TimeFilterState {
  return { day: null, pointTime: '', startTime: '', endTime: '', date: '' };
}

export function applyNowFilter(): TimeFilterState {
  return { ...emptyTimeFilter(), day: new Date().getDay(), pointTime: nowTimeInput() };
}

export function toTimetableFilter(
  s: TimeFilterState,
  termId?: string,
): TimetableTimeFilter {
  const time = s.pointTime.trim();
  const start = s.startTime.trim();
  const end = s.endTime.trim();
  return {
    termId,
    dayOfWeek: s.day ?? undefined,
    time: time || undefined,
    start: start && end ? start : undefined,
    end: start && end ? end : undefined,
    date: s.date.trim() || undefined,
  };
}

export function nowTimeInput(): string {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
}

export function dayKey(d: number): string {
  return DAY_KEYS[d] ?? 'days.sunday';
}

export function shortTime(t: string): string {
  return t.slice(0, 5);
}

export function venueTypeKey(t: number): string {
  // Mirrors VenueType (Lab = 1, LectureHall = 2, Classroom = 3).
  switch (t) {
    case 1:
      return 'venues.lab';
    case 2:
      return 'venues.lectureHall';
    default:
      return 'venues.classroom';
  }
}
