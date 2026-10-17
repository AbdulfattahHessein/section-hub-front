import type { Section, Slot } from '../models/section.models';

export interface PlannedOccurrence {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueName: string;
  dayOfWeek: number;
  /** Local calendar date (YYYY-MM-DD) of the next occurrence. */
  date: string;
  startTime: string;
  endTime: string;
}

function toISODate(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * Derives upcoming occurrences from fixed weekly slots (client-side, no backend).
 * DayOfWeek follows .NET convention (Sunday=0), matching JS Date.getDay().
 * A slot occurring today whose start time already passed rolls to next week.
 */
export function nextSlotOccurrences(
  sections: Section[],
  count = 5,
  now = new Date(),
): PlannedOccurrence[] {
  return buildOccurrences(
    sections.flatMap((s) =>
      (s.slots ?? []).map((slot) => ({
        sectionId: s.id,
        sectionNumber: s.sectionNumber,
        courseCode: s.courseCode,
        courseTitle: s.courseTitle,
        venueName: slot.venueName,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
      })),
    ),
    count,
    now,
  );
}

/** Same derivation directly from flat schedule slots (no sections permission needed). */
export function nextSlotOccurrencesFromSlots(
  slots: Pick<
    Slot,
    | 'sectionId'
    | 'sectionNumber'
    | 'courseCode'
    | 'courseTitle'
    | 'venueName'
    | 'dayOfWeek'
    | 'startTime'
    | 'endTime'
  >[],
  count = 5,
  now = new Date(),
): PlannedOccurrence[] {
  return buildOccurrences(slots, count, now);
}

interface SlotLike {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

function buildOccurrences(items: SlotLike[], count: number, now: Date): PlannedOccurrence[] {
  const out: PlannedOccurrence[] = [];
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const slot of items) {
    const delta = (slot.dayOfWeek - now.getDay() + 7) % 7;
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
    if (delta === 0) {
      const [h, m] = slot.startTime.split(':').map(Number);
      if (h * 60 + (m || 0) <= nowMinutes) date.setDate(date.getDate() + 7);
    }
    out.push({
      sectionId: slot.sectionId,
      sectionNumber: slot.sectionNumber,
      courseCode: slot.courseCode,
      courseTitle: slot.courseTitle,
      venueName: slot.venueName,
      dayOfWeek: slot.dayOfWeek,
      date: toISODate(date),
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
  }

  return out
    .sort((a, b) =>
      a.date < b.date
        ? -1
        : a.date > b.date
          ? 1
          : a.startTime < b.startTime
            ? -1
            : 1,
    )
    .slice(0, count);
}
