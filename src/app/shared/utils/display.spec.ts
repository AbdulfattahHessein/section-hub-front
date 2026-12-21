import { describe, expect, it } from 'vitest';
import { AttendanceStatus } from '../models/attendance.enums';
import { SessionStatus } from '../models/sections.enums';
import { TermType } from '../models/academic.enums';
import {
  attendanceStatusIcon,
  attendanceStatusSeverity,
} from './attendance-status';
import { sessionStatusSeverity } from './session-status';
import { academicYearSelectOption, termSelectOption } from './academic-options';
import { userInitial } from './user-display';

/**
 * Display maps shared by several screens: a wrong severity is a status drawn in the wrong
 * colour, and a wrong option label is a filter that reads as the wrong term.
 */
describe('sessionStatusSeverity', () => {
  it('maps every persisted status', () => {
    expect(sessionStatusSeverity(SessionStatus.Scheduled)).toBe('info');
    expect(sessionStatusSeverity(SessionStatus.Rescheduled)).toBe('warn');
    expect(sessionStatusSeverity(SessionStatus.Cancelled)).toBe('danger');
    expect(sessionStatusSeverity(SessionStatus.Makeup)).toBe('warn');
    expect(sessionStatusSeverity(SessionStatus.Completed)).toBe('success');
  });

  it('stays neutral for a missing or unknown status', () => {
    expect(sessionStatusSeverity(null)).toBe('secondary');
    expect(sessionStatusSeverity(99)).toBe('secondary');
  });
});

describe('attendanceStatusSeverity', () => {
  it('maps every status', () => {
    expect(attendanceStatusSeverity(AttendanceStatus.Present)).toBe('success');
    expect(attendanceStatusSeverity(AttendanceStatus.Absent)).toBe('danger');
    expect(attendanceStatusSeverity(AttendanceStatus.Late)).toBe('warn');
    expect(attendanceStatusSeverity(AttendanceStatus.Excused)).toBe('info');
  });

  it('keeps an unmarked row neutral', () => {
    expect(attendanceStatusSeverity(null)).toBe('secondary');
  });
});

describe('attendanceStatusIcon', () => {
  it('gives every status its own icon', () => {
    const icons = [
      attendanceStatusIcon(AttendanceStatus.Present),
      attendanceStatusIcon(AttendanceStatus.Absent),
      attendanceStatusIcon(AttendanceStatus.Late),
      attendanceStatusIcon(AttendanceStatus.Excused),
    ];

    expect(new Set(icons).size).toBe(icons.length);
    expect(attendanceStatusIcon(99 as AttendanceStatus)).toBe('pi pi-question');
  });
});

describe('academic options', () => {
  it('labels a term by its type and keeps the translation key', () => {
    expect(termSelectOption({ id: 't1', termType: TermType.Fall })).toEqual({
      value: 't1',
      label: 'Fall',
      labelKey: 'academic.fall',
    });
  });

  it('falls back to the raw number for an unknown term type', () => {
    const option = termSelectOption({ id: 't1', termType: 9 });

    expect(option.label).toBe('9');
    expect(option.labelKey).toBeUndefined();
  });

  it('marks an archived year without dropping its name', () => {
    const option = academicYearSelectOption({ id: 'y1', name: '2025/2026', isArchived: true });

    expect(option.labelKey).toBe('academic.yearArchived');
    expect(option.labelParams).toEqual({ name: '2025/2026' });
  });

  it('leaves a live year as its plain name', () => {
    expect(academicYearSelectOption({ id: 'y1', name: '2026/2027', isArchived: false })).toEqual({
      value: 'y1',
      label: '2026/2027',
    });
  });
});

describe('userInitial', () => {
  it('skips the honorific and takes the first real word', () => {
    expect(userInitial('د. أحمد الشريف')).toBe('أ');
    expect(userInitial('م. محمد')).toBe('م');
  });

  it('handles latin names and empty input', () => {
    expect(userInitial('john doe')).toBe('J');
    expect(userInitial('')).toBe('?');
  });
});
