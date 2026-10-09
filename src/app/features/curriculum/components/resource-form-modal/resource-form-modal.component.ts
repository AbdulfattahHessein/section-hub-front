import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent, type SelectOption } from '../../../../shared/select/select.component';
import { ResourceType, TargetAudience, WeekResource } from '../../models/curriculum.models';

export interface ResourceFormValue {
  title: string;
  resourceType: ResourceType;
  url: string;
  targetAudience: TargetAudience;
}

interface ResourceFormModel {
  title: string;
  resourceType: ResourceType;
  url: string;
  targetAudience: TargetAudience;
}

@Component({
  selector: 'app-resource-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
  ],
  templateUrl: './resource-form-modal.component.html',
})
export class ResourceFormModalComponent implements OnInit {
  readonly editing = input<WeekResource | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<ResourceFormValue>();

  protected readonly resourceTypeOptions: readonly SelectOption<ResourceType>[] = [
    { value: ResourceType.Pdf, label: 'PDF', labelKey: 'curriculum.pdf' },
    { value: ResourceType.Slides, label: 'Slides', labelKey: 'curriculum.slides' },
    { value: ResourceType.Video, label: 'Video', labelKey: 'curriculum.video' },
    { value: ResourceType.Link, label: 'Link', labelKey: 'curriculum.link' },
    { value: ResourceType.Other, label: 'Other', labelKey: 'curriculum.other' },
  ];

  protected readonly audienceOptions: readonly SelectOption<TargetAudience>[] = [
    { value: TargetAudience.All, label: 'Everyone', labelKey: 'curriculum.forAll' },
    {
      value: TargetAudience.InstructorsOnly,
      label: 'Instructors only',
      labelKey: 'curriculum.instructorsOnly',
    },
  ];

  private readonly model = signal<ResourceFormModel>({
    title: '',
    resourceType: ResourceType.Pdf,
    url: '',
    targetAudience: TargetAudience.All,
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
            resourceType: v.resourceType,
            url: v.url.trim(),
            targetAudience: v.targetAudience,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        title: editing.title,
        resourceType: editing.resourceType,
        url: editing.url,
        targetAudience: editing.targetAudience,
      });
    }
  }
}
