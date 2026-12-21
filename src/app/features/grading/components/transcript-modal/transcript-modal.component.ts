import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Transcript } from '../../models/grading.models';
import { GradebookService } from '../../services/gradebook.service';

/** Student transcript viewer. Loads its own data and owns bonus revokes. */
@Component({
  selector: 'app-transcript-modal',

  imports: [
    TranslatePipe,
    ButtonDirective,
    Dialog,
    Skeleton,
    TableModule,
    Tag,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './transcript-modal.component.html',
})
export class TranscriptModalComponent implements OnInit {
  private readonly api = inject(GradebookService);
  private readonly translate = inject(TranslateService);
  protected readonly P = AppPermissions;

  readonly offeringId = input.required<string>();
  readonly studentId = input.required<string>();

  readonly closed = output<void>();
  readonly changed = output<void>();

  protected readonly transcript = signal<Transcript | null>(null);
  protected readonly loading = signal(false);
  protected readonly downloading = signal(false);

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.transcript(this.offeringId(), this.studentId()).subscribe({
      next: (t) => {
        this.transcript.set(t);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  revokeBonus(id: string) {
    this.api.revokeBonus(id).subscribe({
      next: () => {
        this.load();
        this.changed.emit();
      },
    });
  }

  /** Downloads the server-rendered PDF (the numbers come from the same handler). */
  downloadPdf() {
    if (this.downloading()) return;
    this.downloading.set(true);
    this.api.transcriptPdf(this.offeringId(), this.studentId()).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `transcript-${this.studentId()}.pdf`;
        anchor.click();
        URL.revokeObjectURL(url);
        this.downloading.set(false);
      },
      error: () => this.downloading.set(false),
    });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
