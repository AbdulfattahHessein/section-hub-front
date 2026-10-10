import { Component, DestroyRef, inject, model, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import {
  LookupService,
  type PersonOption,
} from '../../../../../../core/lookup/lookup.service';
import { UserType } from '../../../../../../core/auth/user-type';
import { SearchClearDirective } from '../../../../../../shared/search-clear/search-clear.directive';

/**
 * Server-side student search (no preload — students can be thousands).
 * Search supports name, email, and university code.
 */
@Component({
  selector: 'app-student-search',
  imports: [TranslatePipe, SearchClearDirective],
  templateUrl: './student-search.component.html',
})
export class StudentSearchComponent {
  private readonly lookup = inject(LookupService);
  private readonly destroyRef = inject(DestroyRef);

  readonly selectedId = model<string | null>(null);

  readonly students = signal<PersonOption[]>([]);
  readonly studentsLoading = signal(false);
  readonly studentSearch = signal('');
  readonly studentMenuOpen = signal(false);
  readonly activeStudentIndex = signal(-1);
  readonly pickedStudent = signal<PersonOption | null>(null);

  private studentSearchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const closeMenu = (e: MouseEvent) => {
      const root = document.getElementById('student-search-root');
      if (root && !root.contains(e.target as Node)) this.studentMenuOpen.set(false);
    };
    document.addEventListener('click', closeMenu);
    this.destroyRef.onDestroy(() => document.removeEventListener('click', closeMenu));
  }

  onStudentSearchInput(value: string) {
    this.studentSearch.set(value);
    this.pickedStudent.set(null);
    this.selectedId.set(null);
    this.activeStudentIndex.set(-1);
    this.studentMenuOpen.set(value.trim().length > 0);
    if (this.studentSearchTimer) clearTimeout(this.studentSearchTimer);
    if (value.trim()) {
      this.studentSearchTimer = setTimeout(() => this.searchStudents(value), 400);
    } else {
      this.students.set([]);
    }
  }

  onStudentKeydown(e: KeyboardEvent) {
    const n = this.students().length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.studentMenuOpen.set(true);
      if (n > 0) this.activeStudentIndex.update((i) => (i + 1) % n);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (n > 0) this.activeStudentIndex.update((i) => (i - 1 + n) % n);
    } else if (e.key === 'Enter') {
      const picked = this.students()[this.activeStudentIndex()];
      if (picked) {
        e.preventDefault();
        this.pickStudent(picked);
      }
    } else if (e.key === 'Escape') {
      this.studentMenuOpen.set(false);
    }
  }

  pickStudent(s: PersonOption) {
    this.pickedStudent.set(s);
    this.selectedId.set(s.id);
    this.studentMenuOpen.set(false);
    this.activeStudentIndex.set(-1);
  }

  clearPickedStudent() {
    this.pickedStudent.set(null);
    this.selectedId.set(null);
    this.studentSearch.set('');
    this.students.set([]);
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
