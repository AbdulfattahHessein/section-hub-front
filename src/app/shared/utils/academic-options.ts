import type { SelectOption } from '../select/select.component';
import { TermType } from '../models/academic.enums';

// Term pickers always list one year's terms (the year is chosen beside them),
// so the label carries only the term name.
const TERM_KEYS: Record<number, string> = {
  [TermType.Fall]: 'academic.fall',
  [TermType.Spring]: 'academic.spring',
  [TermType.Summer]: 'academic.summer',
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

/** Term name only (translated, reactive via labelKey). */
export function termSelectOption(t: {
  id: string;
  termType: number;
}): SelectOption<string> {
  return {
    value: t.id,
    label: TERM_FALLBACK[t.termType] ?? String(t.termType),
    labelKey: TERM_KEYS[t.termType],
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
