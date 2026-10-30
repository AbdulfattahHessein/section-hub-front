import { Component, inject, model, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { UserType } from '../../../../../../core/auth/user-type';
import { LookupService, type PersonOption } from '../../../../../../core/lookup/lookup.service';

/**
 * Server-side student search (no preload — students can be thousands).
 * Search supports name, email, and university code.
 */
@Component({
  selector: 'app-student-search',
  imports: [TranslatePipe, AutoComplete, Skeleton],
  templateUrl: './student-search.component.html',
})
export class StudentSearchComponent {
  private readonly lookup = inject(LookupService);

  readonly selectedId = model<string | null>(null);

  readonly students = signal<PersonOption[]>([]);
  readonly studentsLoading = signal(false);

  /** A new query never keeps the previous pick. */
  onQuery(query: string) {
    this.searchStudents(query);
  }

  /** Typing invalidates the pick; arrow keys (reopening the list) must not. */
  onTyping(event: KeyboardEvent) {
    if (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Delete') {
      this.selectedId.set(null);
    }
  }

  /** The autocomplete reports the chosen option. */
  onPicked(picked: PersonOption) {
    this.selectedId.set(picked.id);
  }

  /** Clear icon or empty input. */
  onCleared() {
    this.selectedId.set(null);
    this.students.set([]);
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
