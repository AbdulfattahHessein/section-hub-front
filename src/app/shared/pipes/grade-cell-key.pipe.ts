import { Pipe } from '@angular/core';

/**
 * Composite key of one gradebook cell ("itemId:studentId").
 * Usage: [class.opacity-50]="savingCell() === (item.id | gradeCellKey: row.studentId)"
 */
@Pipe({ name: 'gradeCellKey', standalone: true })
export class GradeCellKeyPipe {
  transform(itemId: string, studentId: string): string {
    return `${itemId}:${studentId}`;
  }
}
