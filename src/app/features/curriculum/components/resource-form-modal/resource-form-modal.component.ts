import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { ResourceType, TargetAudience, WeekResource } from '../../models/curriculum.models';

export interface ResourceFormValue {
  title: string;
  resourceType: ResourceType;
  url: string;
  targetAudience: TargetAudience;
}

@Component({
  selector: 'app-resource-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './resource-form-modal.component.html',
})
export class ResourceFormModalComponent implements OnInit {
  readonly editing = input<WeekResource | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<ResourceFormValue>();

  protected readonly resourceTypes = [
    ResourceType.Pdf,
    ResourceType.Slides,
    ResourceType.Video,
    ResourceType.Link,
    ResourceType.Other,
  ];

  readonly form = new FormGroup({
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    resourceType: new FormControl<ResourceType>(ResourceType.Pdf, { nonNullable: true }),
    url: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
    targetAudience: new FormControl<TargetAudience>(TargetAudience.All, { nonNullable: true }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        title: editing.title,
        resourceType: editing.resourceType,
        url: editing.url,
        targetAudience: editing.targetAudience,
      });
    }
  }

  resourceTypeKey(t: ResourceType): string {
    switch (t) {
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
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ ...v, title: v.title.trim(), url: v.url.trim() });
  }
}
