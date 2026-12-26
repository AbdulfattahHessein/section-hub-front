/**
 * Counts written the way an Arabic page says them: Arabic-Indic digits, and the word that
 * agrees with the number (1 → يوم, 2 → يومين, 3–10 → أيام, 11+ → يوم again).
 *
 * The app's copy is Egyptian colloquial, so the plural forms are the ones people actually say
 * (دقايق، ساعات، أيام) rather than the formal ones.
 */
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function arabicCount(count: number, one: string, two: string, many: string): string {
  const word = count === 2 ? two : count >= 3 && count <= 10 ? many : one;

  // "دقيقتين" and "ساعتين" already carry the dual, so the digit is only added where it reads.
  return count === 2 ? word : `${toArabicDigits(count)} ${word}`;
}
