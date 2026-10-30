import { Component, inject, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { FileUpload, type FileSelectEvent } from '@openng/optimus-ui/fileupload';
import { Message } from '@openng/optimus-ui/message';
import { TableModule } from '@openng/optimus-ui/table';
import { UserImportResult } from '../../models/user.models';
import { UsersService } from '../../services/users.service';

@Component({
  selector: 'app-users-import-modal',
  imports: [TranslatePipe, ButtonDirective, Dialog, FileUpload, Message, TableModule],
  templateUrl: './users-import-modal.component.html',
})
export class UsersImportModalComponent {
  private readonly api = inject(UsersService);

  readonly closed = output<void>();
  readonly imported = output<void>();

  readonly fileName = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly downloadingTemplate = signal(false);
  readonly result = signal<UserImportResult | null>(null);

  private file: File | null = null;

  protected onFileSelected(event: FileSelectEvent) {
    const picked = event.files[0] ?? null;
    this.file = picked;
    this.fileName.set(picked?.name ?? null);
    this.result.set(null);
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
        if (res.created > 0) this.imported.emit();
      },
      error: () => this.uploading.set(false),
    });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
