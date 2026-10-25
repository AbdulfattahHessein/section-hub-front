import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { Component, inject, model, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { UserType } from '../../../../../../core/auth/user-type';
import { LookupService, type PersonOption } from '../../../../../../core/lookup/lookup.service';

/**
 * Server-side student search (no preload — students can be thousands).
 * Search supports name, email, and university code.
 */
@Component({
  selector: 'app-student-search',
  imports: [
    TranslatePipe,
    Combobox,
    ComboboxPopup,
    ComboboxWidget,
    Listbox,
    Option,
    ButtonDirective,
    InputText,
    Skeleton,
  ],
  templateUrl: './student-search.component.html',
})
export class StudentSearchComponent {
  private readonly lookup = inject(LookupService);

  readonly selectedId = model<string | null>(null);

  readonly students = signal<PersonOption[]>([]);
  readonly studentsLoading = signal(false);
  readonly studentSearch = signal('');
  /** Bound to the combobox `expanded` state, so aria owns the popup lifecycle. */
  readonly studentMenuOpen = signal(false);
  readonly selectedIds = signal<string[]>([]);
  readonly pickedStudent = signal<PersonOption | null>(null);

  /** Runs after the user stops typing; the combobox already tracks the text itself. */
  onQuery(value: string) {
    this.pickedStudent.set(null);
    this.selectedId.set(null);
    this.selectedIds.set([]);
    if (!value.trim()) {
      this.students.set([]);
      this.studentMenuOpen.set(false);
      return;
    }
    this.studentMenuOpen.set(true);
    this.searchStudents(value);
  }

  /** The listbox reports the selected ids; the popup closes itself. */
  onPicked(ids: string[]) {
    const picked = this.students().find((s) => s.id === ids[0]);
    if (!picked) return;
    this.pickedStudent.set(picked);
    this.selectedId.set(picked.id);
    this.studentMenuOpen.set(false);
  }

  clearPickedStudent() {
    this.pickedStudent.set(null);
    this.selectedId.set(null);
    this.studentSearch.set('');
    this.students.set([]);
    this.selectedIds.set([]);
    this.studentMenuOpen.set(false);
  }

  studentLabel(s: PersonOption): string {
    return s.universityCode ? `${s.name} — ${s.universityCode}` : `${s.name} — ${s.email}`;
  }

  private searchStudents(term: string) {
    if (!term?.trim()) {
      this.students.set([]);
      this.studentsLoading.set(false);
      return;
    }
    this.studentsLoading.set(true);
    this.lookup.people({ userType: UserType.Student }, term).subscribe({
      next: (rows) => {
        this.students.set(rows);
        this.studentsLoading.set(false);
      },
      error: () => this.studentsLoading.set(false),
    });
  }
}
