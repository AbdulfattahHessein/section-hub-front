import { OfferingOption } from '../../core/lookup/lookup.service';

/**
 * Course pages open on the offering the person used last, so a TA with one or
 * two courses never starts at "اختر مقرر الترم أولاً" and two clicks.
 *
 * The choice lives per page in localStorage, keyed by the page's own key, so
 * changing course on the sheet does not move the curriculum page.
 */
export const LastOfferingKey = {
  gradebook: 'sectionhub.grading.lastOfferingId',
  curriculum: 'sectionhub.curriculum.lastOfferingId',
  assessments: 'sectionhub.assessments.lastOfferingId',
} as const;

export function readLastOffering(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    // A browser that refuses storage only loses the convenience.
    return null;
  }
}

export function rememberOffering(key: string, id: string | null): void {
  try {
    if (id) localStorage.setItem(key, id);
    else localStorage.removeItem(key);
  } catch {
    // Ignored on purpose: nothing else depends on the stored value.
  }
}

/**
 * What the page should select when it has no choice of its own yet: the
 * remembered offering if it is still in the term, else the only offering when
 * there is exactly one. With several courses and no memory, nothing is picked —
 * guessing there would open the wrong course's data.
 */
export function pickOffering(rows: OfferingOption[], key: string): string | null {
  const remembered = readLastOffering(key);
  if (remembered && rows.some((r) => r.id === remembered)) return remembered;
  return rows.length === 1 ? rows[0].id : null;
}
