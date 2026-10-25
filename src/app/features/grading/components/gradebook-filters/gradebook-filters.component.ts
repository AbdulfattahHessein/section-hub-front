import { Component, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { Select } from '@openng/optimus-ui/select';
import { OfferingOption, SectionOption } from '../../../../core/lookup/lookup.service';

@Component({
  selector: 'app-gradebook-filters',

  imports: [FormsModule, TranslatePipe, Select],
  templateUrl: './gradebook-filters.component.html',
})
export class GradebookFiltersComponent {
  readonly offerings = input.required<OfferingOption[]>();
  readonly sections = input.required<SectionOption[]>();
  readonly filterOfferingId = model<string | null>(null);
  readonly filterSectionId = model<string | null>(null);

  offeringLabel(o: OfferingOption) {
    return `${o.courseCode} ${o.courseTitle}`;
  }

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: this.offeringLabel(o) })),
  );

  readonly sectionOptions = computed(() =>
    this.sections().map((s) => ({ value: s.id, label: s.sectionNumber })),
  );
}
