import { Component, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { FileUpload, type FileSelectEvent } from '@openng/optimus-ui/fileupload';
import { TableModule } from '@openng/optimus-ui/table';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { EnrollImportResult } from '../../models/section.models';
import { EnrollmentsService } from '../../services/enrollments.service';

/**
 * Bulk enrolment from an xlsx sheet. The result (summary + rejected rows) stays
 * in the dialog so the user can fix the file and retry without reopening it.
 */
@Component({
  selector: 'app-enroll-import-modal',
  imports: [
    TranslatePipe,
    ButtonDirective,
    Dialog,
    FileUpload,
    TableModule,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './enroll-import-modal.component.html',
})
export class EnrollImportModalComponent {
  private readonly api = inject(EnrollmentsService);

  readonly sectionId = input.required<string>();

  readonly closed = output<void>();
  readonly imported = output<void>();

  readonly fileName = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly downloadingTemplate = signal(false);
  readonly result = signal<EnrollImportResult | null>(null);

  private file: File | null = null;

  onFileSelected(event: FileSelectEvent) {
    const picked = event.files[0] ?? null;
    this.file = picked;
    this.fileName.set(picked?.name ?? null);
    this.result.set(null);
  }

  downloadTemplate() {
    if (this.downloadingTemplate()) return;
    this.downloadingTemplate.set(true);
    this.api.downloadImportTemplate(this.sectionId()).subscribe({
      next: (blob) => {
        this.downloadingTemplate.set(false);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'section-enrollments-template.xlsx';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.downloadingTemplate.set(false),
    });
  }

  upload() {
    if (!this.file || this.uploading()) return;
    this.uploading.set(true);
    this.api.importEnrollments(this.sectionId(), this.file).subscribe({
      next: (res) => {
        this.uploading.set(false);
        this.result.set(res);
        if (res.enrolled > 0) this.imported.emit();
      },
      error: () => this.uploading.set(false),
    });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
