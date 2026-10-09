import type { SelectOption } from '../../../shared/select/select.component';
import { TermType } from '../models/academic.models';

const TERM_KEYS: Record<number, string> = {
  [TermType.Fall]: 'academic.termFall',
  [TermType.Spring]: 'academic.termSpring',
  [TermType.Summer]: 'academic.termSummer',
};

const TERM_FALLBACK: Record<number, string> = {
  [TermType.Fall]: 'Fall',
  [TermType.Spring]: 'Spring',
  [TermType.Summer]: 'Summer',
};

const OFFERING_KEYS: Record<number, string> = {
  [TermType.Fall]: 'academic.offeringFall',
  [TermType.Spring]: 'academic.offeringSpring',
  [TermType.Summer]: 'academic.offeringSummer',
};

/** `${year} — ${term}` (translated, reactive via labelKey). */
export function termSelectOption(t: {
  id: string;
  academicYearName: string;
  termType: number;
}): SelectOption<string> {
  return {
    value: t.id,
    label: `${t.academicYearName} — ${TERM_FALLBACK[t.termType] ?? t.termType}`,
    labelKey: TERM_KEYS[t.termType],
    labelParams: { year: t.academicYearName },
  };
}

/** `${courseCode} ${courseTitle} — ${year} (${term})` (translated, reactive via labelKey). */
export function offeringSelectOption(o: {
  id: string;
  courseCode: string;
  courseTitle: string;
  academicYearName: string;
  termType: number;
}): SelectOption<string> {
  const course = `${o.courseCode} ${o.courseTitle}`;
  return {
    value: o.id,
    label: `${course} — ${o.academicYearName} (${TERM_FALLBACK[o.termType] ?? o.termType})`,
    labelKey: OFFERING_KEYS[o.termType],
    labelParams: { course, year: o.academicYearName },
  };
}

/** Year name (+ translated archived suffix when needed). */
export function academicYearSelectOption(y: {
  id: string;
  name: string;
  isArchived: boolean;
}): SelectOption<string> {
  return y.isArchived
    ? {
        value: y.id,
        label: `${y.name} — Archived`,
        labelKey: 'academic.yearArchived',
        labelParams: { name: y.name },
      }
    : { value: y.id, label: y.name };
}
