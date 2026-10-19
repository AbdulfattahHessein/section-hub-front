import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Transcript } from '../../models/grading.models';
import { GradebookService } from '../../services/gradebook.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';

/** Student transcript viewer. Loads its own data and owns bonus revokes. */
@Component({
  selector: 'app-transcript-modal',

  imports: [TranslatePipe, HasPermissionDirective, DisableWhenArchivedDirective, ModalComponent],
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
}
