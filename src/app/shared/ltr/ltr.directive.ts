import { Directive } from '@angular/core';

/**
 * Latin text inside an Arabic line.
 *
 * A date, a fraction or a course code is written left to right, but the line it sits in runs
 * right to left. Without a boundary the two runs trade places: "0 / 20" is read "20 / 0", and a
 * date next to a time reads backwards. This sets the direction and isolates the run, so the
 * value keeps its own order however many Latin runs sit beside it.
 *
 * One helper for the whole app instead of a hand-written <bdi> on every new screen:
 *   <span appLtr>{{ row.date | localDate }}</span>
 * Existing <bdi dir="ltr"> wrappers already isolate the same way and need no change.
 */
@Directive({
  selector: '[appLtr]',
  host: { dir: 'ltr', style: 'unicode-bidi: isolate' },
})
export class LtrDirective {}
