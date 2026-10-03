import { Component, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { TermType } from '../../../academic/models/academic.models';
import {
  LookupService,
  OfferingOption,
  SectionOption,
} from '../../../../core/lookup/lookup.service';
import { Gradebook, GradebookRow, Transcript } from '../../models/grading.models';
import { GradebookService } from '../../services/gradebook.service';

@Component({
  selector: 'app-gradebook',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './gradebook.component.html',
  styleUrl: './gradebook.component.css',
})
export class GradebookComponent {
  private readonly api = inject(GradebookService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  readonly auth = inject(AuthStore);
  private readonly academic = inject(AcademicContextService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly offerings = signal<OfferingOption[]>([]);
  readonly sections = signal<SectionOption[]>([]);
  readonly book = signal<Gradebook | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterOfferingId = signal('');
  readonly filterSectionId = signal('');
  readonly savingCell = signal<string | null>(null);

  readonly showBonusModal = signal(false);
  readonly bonusTarget = signal<GradebookRow | null>(null);
  readonly bonusSaving = signal(false);
  readonly bonusError = signal<string | null>(null);

  readonly showTranscriptModal = signal(false);
  readonly transcript = signal<Transcript | null>(null);
  readonly transcriptLoading = signal(false);

  readonly bonusForm = new FormGroup({
    points: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  constructor() {
    // Offerings dropdown follows the global term; stale selection resets.
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
            this.filterOfferingId.set('');
            this.filterSectionId.set('');
            this.book.set(null);
            this.sections.set([]);
          }
        },
      });
    });
  }

  offeringLabel(o: OfferingOption): string {
    const term =
      o.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : o.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${o.courseCode} ${o.courseTitle} — ${o.academicYearName} (${term})`;
  }

  load(): void {
    const oid = this.filterOfferingId();
    if (!oid) {
      this.book.set(null);
      this.sections.set([]);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.lookup.sections(oid).subscribe({ next: (s) => this.sections.set(s) });
    this.api.get(oid, this.filterSectionId() || undefined).subscribe({
      next: (b) => {
        this.book.set(b);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  onFilterOffering(value: string): void {
    this.filterOfferingId.set(value);
    this.filterSectionId.set('');
    this.load();
  }

  onFilterSection(value: string): void {
    this.filterSectionId.set(value);
    this.load();
  }

  cellKey(itemId: string, studentId: string): string {
    return `${itemId}:${studentId}`;
  }

  saveCell(itemId: string, max: number, row: GradebookRow, rawValue: string): void {
    if (rawValue === '' || rawValue === null || rawValue === undefined) return;
    const score = Number(rawValue);
    if (Number.isNaN(score) || score < 0 || score > max) {
      this.error.set(this.translate.instant('grading.scoreRange', { max }));
      this.load();
      return;
    }
    // Half-step grades only (1, 1.5, 2, ...).
    if (Math.round(score * 2) !== score * 2) {
      this.error.set(this.translate.instant('grading.halfStep'));
      this.load();
      return;
    }
    const current = row.scores[itemId];
    if (current !== null && current !== undefined && Number(current) === score) return;
    const key = this.cellKey(itemId, row.studentId);
    this.savingCell.set(key);
    this.api.upsert(itemId, row.studentId, score).subscribe({
      next: () => {
        this.book.update((b) => {
          if (!b) return b;
          const rows = b.rows.map((r) => {
            if (r.studentId !== row.studentId) return r;
            const scores = { ...r.scores, [itemId]: score };
            const raw = Object.values(scores).reduce<number>((a, v) => a + (v ?? 0), 0) + r.bonusTotal;
            return { ...r, scores, rawTotal: raw, cappedTotal: Math.min(raw, b.yearWorkMaxScore) };
          });
          return { ...b, rows };
        });
        this.savingCell.set(null);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.savingCell.set(null);
        this.load();
      },
    });
  }

  openBonus(row: GradebookRow): void {
    this.bonusTarget.set(row);
    this.bonusForm.reset({ points: 1, reason: '' });
    this.bonusError.set(null);
    this.showBonusModal.set(true);
  }

  submitBonus(): void {
    const target = this.bonusTarget();
    if (!target || this.bonusForm.invalid || this.bonusSaving()) {
      this.bonusForm.markAllAsTouched();
      return;
    }
    const v = this.bonusForm.getRawValue();
    this.bonusSaving.set(true);
    this.bonusError.set(null);
    this.api.grantBonus(this.filterOfferingId(), target.studentId, Number(v.points), v.reason.trim()).subscribe({
      next: () => {
        this.bonusSaving.set(false);
        this.showBonusModal.set(false);
        this.load();
      },
      error: (err) => {
        this.bonusError.set(this.msg(err));
        this.bonusSaving.set(false);
      },
    });
  }

  openTranscript(row: GradebookRow): void {
    this.showTranscriptModal.set(true);
    this.transcript.set(null);
    this.transcriptLoading.set(true);
    this.api.transcript(this.filterOfferingId(), row.studentId).subscribe({
      next: (t) => {
        this.transcript.set(t);
        this.transcriptLoading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.transcriptLoading.set(false);
        this.showTranscriptModal.set(false);
      },
    });
  }

  revokeBonus(id: string): void {
    this.api.revokeBonus(id).subscribe({
      next: () => {
        const t = this.transcript();
        if (t) this.openTranscriptRefresh(t.studentId);
        this.load();
      },
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  private openTranscriptRefresh(studentId: string): void {
    this.transcriptLoading.set(true);
    this.api.transcript(this.filterOfferingId(), studentId).subscribe({
      next: (t) => {
        this.transcript.set(t);
        this.transcriptLoading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.transcriptLoading.set(false);
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}


