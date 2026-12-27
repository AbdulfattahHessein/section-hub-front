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

export function readLastOffering(key: string, userId?: string | null): string | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    // One browser can hold two accounts (a TA who also studies, a shared machine), so a stored
    // course only counts for the person who stored it.
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as { u?: string | null; id?: string };
      if (userId && parsed.u && parsed.u !== userId) return null;
      return parsed.id ?? null;
    }
    return userId ? null : raw;
  } catch {
    // A browser that refuses storage only loses the convenience.
    return null;
  }
}

export function rememberOffering(key: string, id: string | null, userId?: string | null): void {
  try {
    if (id) localStorage.setItem(key, JSON.stringify({ u: userId ?? null, id }));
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
export function pickOffering(
  rows: OfferingOption[],
  key: string,
  userId?: string | null,
): string | null {
  const remembered = readLastOffering(key, userId);
  if (remembered && rows.some((r) => r.id === remembered)) return remembered;
  return rows.length === 1 ? rows[0].id : null;
}
