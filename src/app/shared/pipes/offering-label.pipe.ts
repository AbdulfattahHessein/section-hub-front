import { Pipe } from '@angular/core';
import { OfferingOption } from '../../core/lookup/lookup.service';

/**
 * Short label for an offering option: "CODE Title".
 * Usage: {{ o | offeringLabel }}
 */
@Pipe({ name: 'offeringLabel', standalone: true })
export class OfferingLabelPipe {
  transform(value: OfferingOption | null | undefined): string {
    if (!value) return '';
    return `${value.courseCode} ${value.courseTitle}`;
  }
}
