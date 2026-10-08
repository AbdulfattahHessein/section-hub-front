import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { ResourceType, TargetAudience, WeekResource } from '../../models/curriculum.models';

export interface ResourceFormValue {
  title: string;
  resourceType: ResourceType;
  url: string;
  targetAudience: TargetAudience;
}

// Native <select> values are strings; enums are numeric and converted on submit.
interface ResourceFormModel {
  title: string;
  resourceType: string;
  url: string;
  targetAudience: string;
}

@Component({
  selector: 'app-resource-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './resource-form-modal.component.html',
})
export class ResourceFormModalComponent implements OnInit {
  readonly editing = input<WeekResource | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<ResourceFormValue>();

  protected readonly resourceTypes = [
    ResourceType.Pdf,
    ResourceType.Slides,
    ResourceType.Video,
    ResourceType.Link,
    ResourceType.Other,
  ];

  private readonly model = signal<ResourceFormModel>({
    title: '',
    resourceType: String(ResourceType.Pdf),
    url: '',
    targetAudience: String(TargetAudience.All),
  });

  readonly resourceForm = form(
    this.model,
    (p) => {
      required(p.title);
      maxLength(p.title, 256);
      required(p.url);
      maxLength(p.url, 2000);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            title: v.title.trim(),
            resourceType: Number(v.resourceType) as ResourceType,
            url: v.url.trim(),
            targetAudience: Number(v.targetAudience) as TargetAudience,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        title: editing.title,
        resourceType: String(editing.resourceType),
        url: editing.url,
        targetAudience: String(editing.targetAudience),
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
}
