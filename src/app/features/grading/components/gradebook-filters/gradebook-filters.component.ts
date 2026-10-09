import { Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { OfferingOption, SectionOption } from '../../../../core/lookup/lookup.service';
import { SelectComponent } from '../../../../shared/select/select.component';

@Component({
  selector: 'app-gradebook-filters',

  imports: [TranslatePipe, SelectComponent],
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
