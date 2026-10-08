import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import {
  DisabledReason,
  FormValueControl,
  ValidationError,
  WithOptionalFieldTree,
} from '@angular/forms/signals';

export interface SelectOption<T> {
  value: T;
  label: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-select',
  standalone: true,
  templateUrl: './select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent<T> implements FormValueControl<T | T[] | null> {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchSubject = new Subject<string>();

  // ============================================================
  // Template References
  // ============================================================

  readonly triggerBtn = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');
  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly optionsList = viewChild<ElementRef<HTMLDivElement>>('optionsList');

  // ============================================================
  // Signal Forms
  // ============================================================

  readonly value = model<T | T[] | null>(null);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touched = input(false);
  readonly invalid = input(false);
  readonly errors = input<readonly ValidationError[]>([]);
  readonly disabledReasons = input<readonly WithOptionalFieldTree<DisabledReason>[]>([]);
  readonly required = input(false);
  readonly touch = output<void>();

  // ============================================================
  // Configuration
  // ============================================================

  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly multiple = input(false);
  readonly searchable = input(true);
  readonly clearable = input(true);
  readonly selectAllEnabled = input(true);
  readonly label = input('');
  readonly placeholder = input('Select...');
  readonly searchPlaceholder = input('Search...');
  readonly loading = input(false);
  readonly loadingText = input('Loading...');
  readonly noResultsText = input('No results found');
  readonly selectAllText = input('Select all');
  readonly clearText = input('Clear');
  readonly maxVisibleTags = input(2);
  readonly compareWith = input<(a: T, b: T) => boolean>((a, b) => Object.is(a, b));

  // إعدادات البحث من خلال الباك إند
  readonly remoteSearch = input(false);
  readonly debounceTimeMs = input(300);
  readonly searchChange = output<string>();

  // ============================================================
  // Internal State
  // ============================================================

  readonly opened = signal(false);
  readonly searchTerm = signal('');
  readonly activeIndex = signal(-1);

  constructor() {
    // إرسال كلمة البحث للباك إند مع Debounce
    this.searchSubject
      .pipe(
        debounceTime(this.debounceTimeMs()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((term) => {
        this.searchChange.emit(term);
      });

    // ضمان بقاء activeIndex داخل الحدود عند تصفية النتائج
    effect(() => {
      const opts = this.filteredOptions();
      const currentIdx = this.activeIndex();

      if (opts.length === 0) {
        this.activeIndex.set(-1);
      } else if (currentIdx >= opts.length) {
        this.activeIndex.set(this.findNextEnabledIndex(-1, 1));
      }
    });
  }

  // ============================================================
  // Computed State
  // ============================================================

  readonly filteredOptions = computed(() => {
    // في حالة البحث السحابي/الباك إند، لا نفلتر محلياً لأن الباك إند هو من يرسل النتائج
    if (this.remoteSearch()) {
      return this.options();
    }

    const term = this.searchTerm().trim().toLocaleLowerCase();
    if (!term) {
      return this.options();
    }

    return this.options().filter((option) => option.label.toLocaleLowerCase().includes(term));
  });

  readonly selectedValues = computed<T[]>(() => {
    const value = this.value();

    if (value === null || value === undefined) {
      return [];
    }

    if (Array.isArray(value)) {
      return value;
    }

    return [value];
  });

  readonly selectedOptions = computed(() => {
    const selected = this.selectedValues();

    return this.options().filter((option) =>
      selected.some((value) => this.isEqual(value, option.value)),
    );
  });

  readonly hasValue = computed(() => this.selectedValues().length > 0);

  readonly selectedCount = computed(() => this.selectedValues().length);

  readonly visibleSelectedOptions = computed(() =>
    this.selectedOptions().slice(0, this.maxVisibleTags()),
  );

  readonly remainingSelectedCount = computed(() =>
    Math.max(0, this.selectedCount() - this.maxVisibleTags()),
  );

  readonly allSelected = computed(() => {
    if (!this.multiple()) {
      return false;
    }

    const selectable = this.options().filter((option) => !option.disabled);

    if (!selectable.length) {
      return false;
    }

    return selectable.every((option) => this.isSelected(option.value));
  });

  // ============================================================
  // Dropdown Lifecycle
  // ============================================================

  open(): void {
    if (this.disabled() || this.readonly()) {
      return;
    }

    this.opened.set(true);

    const initialIndex =
      !this.multiple() && this.hasValue()
        ? this.filteredOptions().findIndex((opt) =>
            this.isEqual(opt.value, this.selectedValues()[0]),
          )
        : -1;

    this.activeIndex.set(
      initialIndex !== -1 && !this.filteredOptions()[initialIndex]?.disabled
        ? initialIndex
        : this.findNextEnabledIndex(-1, 1),
    );

    queueMicrotask(() => {
      if (this.searchable()) {
        this.searchInput()?.nativeElement.focus();
      }
      this.scrollToActive();
    });
  }

  close(): void {
    if (!this.opened()) {
      return;
    }

    this.opened.set(false);
    this.searchTerm.set('');
    this.activeIndex.set(-1);

    if (this.remoteSearch()) {
      this.searchSubject.next('');
    }

    this.touch.emit();
    this.triggerBtn()?.nativeElement.focus();
  }

  toggle(): void {
    if (this.opened()) {
      this.close();
    } else {
      this.open();
    }
  }

  // ============================================================
  // Selection
  // ============================================================

  selectOption(option: SelectOption<T>): void {
    if (option.disabled || this.disabled() || this.readonly()) {
      return;
    }

    if (this.multiple()) {
      this.toggleMultiple(option.value);
      return;
    }

    this.value.set(option.value);
    this.close();
  }

  toggleMultiple(value: T): void {
    if (this.disabled() || this.readonly()) {
      return;
    }

    const current = this.selectedValues();
    const exists = current.some((item) => this.isEqual(item, value));

    const next = exists
      ? current.filter((item) => !this.isEqual(item, value))
      : [...current, value];

    this.value.set(next);
  }

  isSelected(value: T): boolean {
    return this.selectedValues().some((item) => this.isEqual(item, value));
  }

  clear(): void {
    if (this.disabled() || this.readonly()) {
      return;
    }

    this.value.set(this.multiple() ? [] : null);
  }

  selectAll(): void {
    if (!this.multiple() || this.disabled() || this.readonly()) {
      return;
    }

    const values = this.options()
      .filter((option) => !option.disabled)
      .map((option) => option.value);

    this.value.set(values);
  }

  // ============================================================
  // Search & Navigation
  // ============================================================

  onSearch(value: string): void {
    this.searchTerm.set(value);
    this.activeIndex.set(this.findNextEnabledIndex(-1, 1));

    if (this.remoteSearch()) {
      this.searchSubject.next(value);
    }
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        this.open();
        break;

      case 'Escape':
        if (this.opened()) {
          event.preventDefault();
          this.close();
        }
        break;
    }
  }

  onSearchKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveActive(1);
        break;

      case 'ArrowUp':
        event.preventDefault();
        this.moveActive(-1);
        break;

      case 'Enter':
        event.preventDefault();
        this.selectActive();
        break;

      case 'Escape':
        event.preventDefault();
        this.close();
        break;
    }
  }

  onPanelKeydown(event: KeyboardEvent): void {
    if (event.target === this.searchInput()?.nativeElement) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveActive(1);
        break;

      case 'ArrowUp':
        event.preventDefault();
        this.moveActive(-1);
        break;

      case 'Home':
        event.preventDefault();
        this.activeIndex.set(this.findNextEnabledIndex(-1, 1));
        this.scrollToActive();
        break;

      case 'End':
        event.preventDefault();
        this.activeIndex.set(this.findNextEnabledIndex(this.filteredOptions().length, -1));
        this.scrollToActive();
        break;

      case 'Enter':
      case ' ':
        event.preventDefault();
        this.selectActive();
        break;

      case 'Escape':
        event.preventDefault();
        this.close();
        break;
    }
  }

  private selectActive(): void {
    const option = this.filteredOptions()[this.activeIndex()];
    if (option && !option.disabled) {
      this.selectOption(option);
    }
  }

  private moveActive(direction: 1 | -1): void {
    this.activeIndex.set(this.findNextEnabledIndex(this.activeIndex(), direction));
    this.scrollToActive();
  }

  private findNextEnabledIndex(start: number, direction: 1 | -1): number {
    const options = this.filteredOptions();
    let index = start + direction;

    while (index >= 0 && index < options.length) {
      if (!options[index].disabled) {
        return index;
      }
      index += direction;
    }

    return start >= 0 && start < options.length && !options[start].disabled ? start : -1;
  }

  private scrollToActive(): void {
    const container = this.optionsList()?.nativeElement;
    if (!container) return;

    const activeEl = container.children[this.activeIndex()] as HTMLElement | undefined;
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }

  // ============================================================
  // Outside Click & Comparison
  // ============================================================

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.opened()) {
      return;
    }

    const target = event.target as Node;
    if (!this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  private isEqual(a: T, b: T): boolean {
    return this.compareWith()(a, b);
  }
}
