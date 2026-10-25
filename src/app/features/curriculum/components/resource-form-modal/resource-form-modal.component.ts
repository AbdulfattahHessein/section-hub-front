import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { WeekResource } from '../../models/curriculum.models';
import { ResourceType } from '../../../../shared/models/curriculum.enums';

export interface ResourceFormValue {
  title: string;
  resourceType: ResourceType;
  url: string;
  isPublic: boolean;
}

interface ResourceFormModel {
  title: string;
  resourceType: ResourceType;
  url: string;
  isPublic: boolean;
}

@Component({
  selector: 'app-resource-form-modal',

  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    Select,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './resource-form-modal.component.html',
})
export class ResourceFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  readonly editing = input<WeekResource | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<ResourceFormValue>();

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  protected readonly resourceTypeOptions = computed(() => {
    this.langChanged();
    return [
      { value: ResourceType.Pdf, label: this.translate.instant('curriculum.pdf') },
      { value: ResourceType.Slides, label: this.translate.instant('curriculum.slides') },
      { value: ResourceType.Video, label: this.translate.instant('curriculum.video') },
      { value: ResourceType.Link, label: this.translate.instant('curriculum.link') },
      { value: ResourceType.Other, label: this.translate.instant('curriculum.other') },
    ];
  });

  protected readonly visibilityOptions = computed(() => {
    this.langChanged();
    return [
      { value: true, label: this.translate.instant('curriculum.public') },
      { value: false, label: this.translate.instant('curriculum.private') },
    ];
  });

  protected readonly model = signal<ResourceFormModel>({
    title: '',
    resourceType: ResourceType.Pdf,
    url: '',
    isPublic: true,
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
            isPublic: v.isPublic,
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
        isPublic: editing.isPublic,
      });
    }
  }

  protected setResourceType(resourceType: ResourceType) {
    this.model.update((m) => ({ ...m, resourceType }));
  }

  protected setVisibility(isPublic: boolean) {
    this.model.update((m) => ({ ...m, isPublic }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
