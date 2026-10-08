import { Pipe } from '@angular/core';
import { TermType } from '../../features/academic/models/academic.models';

/**
 * Maps TermType to its translation key.
 * Usage: {{ row.termType | termType | translate }}
 */
@Pipe({ name: 'termType', standalone: true })
export class TermTypePipe {
  transform(value: TermType | null | undefined): string {
    switch (value) {
      case TermType.Fall:
        return 'academic.fall';
      case TermType.Spring:
        return 'academic.spring';
      case TermType.Summer:
        return 'academic.summer';
      default:
        return 'academic.fall';
    }
  }
}
