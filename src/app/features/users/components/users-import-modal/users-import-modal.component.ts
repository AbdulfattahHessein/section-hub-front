import { Component, inject, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { FileUpload, type FileSelectEvent } from '@openng/optimus-ui/fileupload';
import { Message } from '@openng/optimus-ui/message';
import { TableModule } from '@openng/optimus-ui/table';
import { UserImportPreview, UserImportResult } from '../../models/user.models';
import { UsersService } from '../../services/users.service';

@Component({
  selector: 'app-users-import-modal',
  imports: [TranslatePipe, ButtonDirective, Dialog, FileUpload, Message, TableModule],
  templateUrl: './users-import-modal.component.html',
  styles: `
    /* A column heading is a phrase, not a code: it stays on one line. */
    .preview-head {
      white-space: nowrap;
    }

    /* The last column carries a sentence ("الكود الجامعي '20260001' مسجل بالفعل"), not a code.
       Without a floor it shrank to a few characters and wrapped one letter per line. */
    .preview-head:last-child {
      min-width: 13rem;
    }
  `,
})
export class UsersImportModalComponent {
  private readonly api = inject(UsersService);

  readonly closed = output<void>();
  readonly imported = output<void>();

  readonly fileName = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly downloadingTemplate = signal(false);
  readonly result = signal<UserImportResult | null>(null);

  /** What the sheet holds, read before anything is written. */
  readonly preview = signal<UserImportPreview | null>(null);
  readonly previewing = signal(false);
  readonly previewFailed = signal(false);
  /** True while a dragged file is over the drop zone. */
  readonly dragging = signal(false);

  /**
   * How tall the sheet's rows may get before they scroll. The dialog has to hold the hint, the
   * picker, the summary and the footer too: a fixed 26rem pushed the last rows under the footer
   * on a laptop screen, so the sheet takes what the viewport has left, up to a comfortable 26rem.
   */
  readonly sheetHeight = 'min(26rem, calc(100vh - 32rem))';

  private file: File | null = null;

  protected onFileSelected(event: FileSelectEvent) {
    this.takeFile(event.files[0] ?? null);
  }

  protected onDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dragging.set(true);
  }

  protected onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(false);
  }

  protected onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(false);
    this.takeFile(event.dataTransfer?.files?.[0] ?? null);
  }

  /** One entry point for both ways of choosing the sheet: the picker and the drop zone. */
  private takeFile(file: File | null) {
    this.result.set(null);
    this.preview.set(null);
    this.previewFailed.set(false);

    if (!file) {
      this.file = null;
      this.fileName.set(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.file = null;
      this.fileName.set(file.name);
      this.previewFailed.set(true);
      return;
    }

    this.file = file;
    this.fileName.set(file.name);
    this.previewing.set(true);
    this.api.previewImport(file).subscribe({
      next: (res) => {
        this.previewing.set(false);
        this.preview.set(res);
      },
      error: () => {
        this.previewing.set(false);
        this.previewFailed.set(true);
      },
    });
  }

  protected downloadTemplate() {
    if (this.downloadingTemplate()) return;
    this.downloadingTemplate.set(true);
    this.api.downloadTemplate().subscribe({
      next: (blob) => {
        this.downloadingTemplate.set(false);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'students-import-template.xlsx';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.downloadingTemplate.set(false),
    });
  }

  protected upload() {
    if (!this.file || this.uploading()) return;
    this.uploading.set(true);
    this.api.import(this.file).subscribe({
      next: (res) => {
        this.uploading.set(false);
        this.result.set(res);
        this.preview.set(null);
        if (res.created > 0) this.imported.emit();
      },
      error: () => this.uploading.set(false),
    });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
