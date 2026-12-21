/** ISO yyyy-mm-dd of a weekday within the coming week (today = today). */
export function isoOfDay(day: number, now: Date = new Date()): string {
  const delta = (day - now.getDay() + 7) % 7;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
}

/** Tomorrow's weekday and date, wrapping at the end of the week. */
export function tomorrowOf(now: Date = new Date()): { day: number; iso: string } {
  const day = (now.getDay() + 1) % 7;
  return { day, iso: isoOfDay(day, now) };
}
