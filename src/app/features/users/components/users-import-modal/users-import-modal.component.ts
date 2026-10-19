import { Component, inject, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { UserImportResult } from '../../models/user.models';
import { UsersService } from '../../services/users.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';

@Component({
  selector: 'app-users-import-modal',
  imports: [TranslatePipe, ModalComponent],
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

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const picked = input.files?.[0] ?? null;
    this.file = picked;
    this.fileName.set(picked?.name ?? null);
    this.result.set(null);
  }

  downloadTemplate() {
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

  upload() {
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
}
