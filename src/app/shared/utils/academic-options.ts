import { TermType } from '../models/academic.enums';

/** Minimal translated option shape the shell's academic pickers consume. */
interface SelectOption<T> {
  value: T;
  label: string;
  labelKey?: string;
  labelParams?: Record<string, string | number>;
}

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

/** Term name only (translated, reactive via labelKey). */
export function termSelectOption(t: { id: string; termType: number }): SelectOption<string> {
  return {
    value: t.id,
    label: TERM_FALLBACK[t.termType] ?? String(t.termType),
    labelKey: TERM_KEYS[t.termType],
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
