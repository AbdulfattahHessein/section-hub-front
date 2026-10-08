import { Pipe } from '@angular/core';
import { ResourceType } from '../../features/curriculum/models/curriculum.models';

/**
 * Maps ResourceType to its translation key.
 * Usage: {{ r.resourceType | resourceType | translate }}
 */
@Pipe({ name: 'resourceType', standalone: true })
export class ResourceTypePipe {
  transform(value: ResourceType | null | undefined): string {
    switch (value) {
      case ResourceType.Pdf:
        return 'curriculum.pdf';
      case ResourceType.Slides:
        return 'curriculum.slides';
      case ResourceType.Video:
        return 'curriculum.video';
      case ResourceType.Link:
        return 'curriculum.link';
      case ResourceType.Other:
        return 'curriculum.other';
      default:
        return 'curriculum.other';
    }
  }
}
