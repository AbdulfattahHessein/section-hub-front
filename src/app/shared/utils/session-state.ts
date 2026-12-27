import { SessionStatus } from '../models/sections.enums';
import type { TagSeverity } from './attendance-status';

/**
 * What a session's chip says. {@link SessionStatus} records the *schedule* — scheduled,
 * rescheduled, cancelled — and it never moves once the meeting has happened, which is why a
 * session from two weeks ago still read "مجدول". This adds the delivery side: a date that has
 * passed is either signed off (منعقدة) or still waiting for that sign-off (بانتظار الاعتماد).
 *
 * The comparison is by day, not by clock: a session dated today stays "ahead" until tomorrow.
 * That keeps the chip, the list filter and the section counters on one answer instead of three
 * that disagree around midnight.
 */
export enum SessionState {
  Ahead = 'ahead',
  PendingApproval = 'pending',
  Held = 'held',
  Rescheduled = 'rescheduled',
  Cancelled = 'cancelled',
}

export interface SessionStateInput {
  status: SessionStatus | number;
  /** yyyy-mm-dd (a date-only value from the API). */
  date: string;
  attendanceClosedAt?: string | null;
  /**
   * The API's own answer: cancelled / held / pending / rescheduled / upcoming. It wins when it
   * is there, so the rule lives in one place instead of being re-derived per screen.
   */
  attendanceState?: string | null;
}

const FROM_API: Record<string, SessionState> = {
  cancelled: SessionState.Cancelled,
  held: SessionState.Held,
  pending: SessionState.PendingApproval,
  rescheduled: SessionState.Rescheduled,
  upcoming: SessionState.Ahead,
};

/** Local yyyy-mm-dd, so the comparison never drifts through UTC. */
export function dayOf(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function sessionState(s: SessionStateInput, today: Date = new Date()): SessionState {
  const fromApi = s.attendanceState ? FROM_API[s.attendanceState] : undefined;
  if (fromApi) return fromApi;
  if (s.status === SessionStatus.Cancelled) return SessionState.Cancelled;
  // A signed-off sheet is the fact, whenever the date falls: the numbers are frozen.
  if (s.attendanceClosedAt) return SessionState.Held;
  const date = (s.date ?? '').slice(0, 10);
  if (date && date < dayOf(today)) return SessionState.PendingApproval;
  if (s.status === SessionStatus.Rescheduled) return SessionState.Rescheduled;
  return SessionState.Ahead;
}

/** Translation key for the session's chip. */
export function sessionStateKey(s: SessionStateInput, today?: Date): string {
  switch (sessionState(s, today)) {
    case SessionState.Cancelled:
      return 'sections.cancelled';
    case SessionState.Held:
      return 'sections.held';
    case SessionState.PendingApproval:
      return 'sections.pendingApproval';
    case SessionState.Rescheduled:
      return 'sections.rescheduled';
    default:
      // A makeup still ahead of us keeps its own label: that is the useful fact about it.
      return s.status === SessionStatus.Makeup ? 'sections.makeup' : 'sections.scheduled';
  }
}

export function sessionStateSeverity(s: SessionStateInput, today?: Date): TagSeverity {
  switch (sessionState(s, today)) {
    case SessionState.Cancelled:
      return 'danger';
    case SessionState.Held:
      return 'success';
    case SessionState.PendingApproval:
      return 'warn';
    case SessionState.Rescheduled:
      return 'warn';
    default:
      return s.status === SessionStatus.Makeup ? 'warn' : 'info';
  }
}
