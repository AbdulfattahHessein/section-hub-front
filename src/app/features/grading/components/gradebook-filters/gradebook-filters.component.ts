import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { OfferingOption, SectionOption } from '../../../../core/lookup/lookup.service';

@Component({
  selector: 'app-gradebook-filters',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './gradebook-filters.component.html',
})
export class GradebookFiltersComponent {
  readonly offerings = input.required<OfferingOption[]>();
  readonly sections = input.required<SectionOption[]>();
  readonly filterOfferingId = input<string>('');
  readonly filterSectionId = input<string>('');

  readonly offeringChange = output<string>();
  readonly sectionChange = output<string>();

  offeringLabel(o: OfferingOption): string {
    return `${o.courseCode} ${o.courseTitle}`;
  }
}
