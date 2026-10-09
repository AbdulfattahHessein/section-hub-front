import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { Subject, of, timer } from 'rxjs';
import { debounce, distinctUntilChanged } from 'rxjs/operators';

import { DisabledReason, FormValueControl, WithOptionalFieldTree } from '@angular/forms/signals';

export interface SelectOption<T> {
  value: T;
  label: string;
  /** مفتاح ترجمة اختياري — لو موجود بيتعرض بدل label (وبيبقى reactive مع تغيير اللغة). */
  labelKey?: string;
  /** params بتتبعت مع labelKey للـ translate pipe (e.g. أسماء dynamic). */
  labelParams?: Record<string, string | number>;
  disabled?: boolean;
}

/** القيمة حسب وضع الاختيار: مفرد `T | null` أو متعدد `T[]`. */
export type SelectValue<T, M extends boolean = false> = M extends true ? T[] : T | null;

/** مقاس الـ select (افتراضي md). */
export type SelectSize = 'xs' | 'sm' | 'md';

let nextSelectId = 0;

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './select.component.html',
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent<T, M extends boolean = false>
  implements FormValueControl<SelectValue<T, M>>
{
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly searchSubject = new Subject<string>();

  /** يمنع mouseenter من تصفير activeIndex أثناء التنقل بالأسهم */
  private isKeyboardNavigating = false;

  /** Unique id prefix for aria relationships (label / listbox / options). */
  private readonly uid = `app-select-${nextSelectId++}`;
  readonly labelId = `${this.uid}-label`;
  readonly listboxId = `${this.uid}-listbox`;

  // ============================================================
  // Template References
  // ============================================================

  readonly triggerBtn = viewChild<ElementRef<HTMLElement>>('triggerBtn');
  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly optionsList = viewChild<ElementRef<HTMLDivElement>>('optionsList');

  // ============================================================
  // Signal Forms
  // ============================================================

  // M يُستنتج من `multiple` فقط (NoInfer يمنع الاستنتاج من `value`).
  // اكتب `[multiple]="false"` صريحاً عشان الـ value تبقى `T | null`.
  readonly value = model<SelectValue<T, NoInfer<M>>>(null as SelectValue<T, M>);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touched = input(false);
  readonly invalid = input(false);
  readonly disabledReasons = input<readonly WithOptionalFieldTree<DisabledReason>[]>([]);
  readonly required = input(false);
  readonly touch = output<void>();
  private readonly initialValue: SelectValue<T, M> = this.value();

  focus(): void {
    if (this.disabled()) {
      return;
    }

    if (this.opened() && this.searchable()) {
      this.searchInput()?.nativeElement.focus();
    } else {
      this.triggerBtn()?.nativeElement.focus();
    }
  }

  reset(value?: SelectValue<T, M>): void {
    const fallback = (this.multiple() ? [] : null) as SelectValue<T, M>;
    const nextVal = value !== undefined ? value : (this.initialValue ?? fallback);

    this.value.set(nextVal);
    this.searchTerm.set('');
    this.activeIndex.set(-1);

    if (this.opened()) {
      this.close();
    }
  }

  // ============================================================
  // Configuration
  // ============================================================

  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly multiple = input<M>(false as M);
  readonly size = input<SelectSize>('md');
  readonly searchable = input(true);
  readonly clearable = input(true);
  readonly selectAllEnabled = input(true);
  readonly label = input('');

  readonly placeholder = input<string>();
  readonly searchPlaceholder = input<string>();
  readonly loadingText = input<string>();
  readonly noResultsText = input<string>();
  readonly selectAllText = input<string>();
  readonly clearText = input<string>();

  readonly loading = input(false);
  readonly maxVisibleTags = input(2);
  readonly compareWith = input<(a: T, b: T) => boolean>((a, b) => Object.is(a, b));

  readonly remoteSearch = input(false);
  readonly debounceTimeMs = input(300);
  readonly searchChange = output<string>();

  // ============================================================
  // Internal State
  // ============================================================

  readonly opened = signal(false);
  readonly searchTerm = signal('');
  readonly activeIndex = signal(-1);

  /**
   * ذاكرة لكل الـ options السابقة مع تفادي التكرار وضمان الحفاظ على العناصر المختارة
   */
  private readonly knownOptions = linkedSignal<readonly SelectOption<T>[], SelectOption<T>[]>({
    source: this.options,
    computation: (opts, previous) => {
      const merged = previous ? [...previous.value] : [];

      for (const opt of opts) {
        const idx = merged.findIndex((known) => this.isEqual(known.value, opt.value));
        if (idx === -1) {
          merged.push(opt);
        } else {
          merged[idx] = opt;
        }
      }

      return merged;
    },
  });

  constructor() {
    // Capture phase: الـ modal-box بيعمل stopPropagation للـ clicks جواه،
    // فـ document listener العادي (bubble) مبيشوفهاش. الـ capture بيتنفذ قبلها.
    const onDocumentClickCapture = (event: MouseEvent) => this.onDocumentClick(event);
    this.document.addEventListener('click', onDocumentClickCapture, true);
    this.destroyRef.onDestroy(() =>
      this.document.removeEventListener('click', onDocumentClickCapture, true),
    );

    this.searchSubject
      .pipe(
        debounce((term) => (term === '' ? of(0) : timer(this.debounceTimeMs()))),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((term) => {
        this.searchChange.emit(term);
      });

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
    const value = this.value() as T | T[] | null;

    if (value === null || value === undefined) {
      return [];
    }

    if (Array.isArray(value)) {
      return value;
    }

    return [value];
  });

  readonly selectedOptions = computed(() => {
    const known = this.knownOptions();

    return this.selectedValues().map((value) => {
      const found = known.find((option) => this.isEqual(option.value, value));
      // Fallback في حال تم تعيين القيمة مسبقاً قبل وصول الخيارات من الـ API
      return found ?? { value, label: String(value) };
    });
  });

  readonly hasValue = computed(() => this.selectedValues().length > 0);

  readonly selectedCount = computed(() => this.selectedValues().length);

  readonly visibleSelectedOptions = computed(() =>
    this.selectedOptions().slice(0, this.maxVisibleTags()),
  );

  readonly remainingSelectedCount = computed(() =>
    Math.max(0, this.selectedCount() - this.visibleSelectedOptions().length),
  );

  readonly allSelected = computed(() => {
    if (!this.multiple()) {
      return false;
    }

    const selectable = this.filteredOptions().filter((option) => !option.disabled);

    if (!selectable.length) {
      return false;
    }

    return selectable.every((option) => this.isSelected(option.value));
  });

  readonly activeOptionId = computed(() =>
    this.opened() && this.activeIndex() >= 0 ? this.optionId(this.activeIndex()) : null,
  );

  optionId(index: number): string {
    return `${this.uid}-option-${index}`;
  }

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

  close(restoreFocus = true): void {
    if (!this.opened()) {
      return;
    }

    const hadSearchTerm = this.searchTerm() !== '';

    this.opened.set(false);
    this.searchTerm.set('');
    this.activeIndex.set(-1);

    if (this.remoteSearch() && hadSearchTerm) {
      this.searchSubject.next('');
    }

    this.touch.emit();

    if (restoreFocus) {
      this.triggerBtn()?.nativeElement.focus();
    }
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

    this.value.set(option.value as SelectValue<T, M>);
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

    this.value.set(next as SelectValue<T, M>);
  }

  removeTag(value: T): void {
    this.toggleMultiple(value);
    this.triggerBtn()?.nativeElement.focus();
  }

  isSelected(value: T): boolean {
    return this.selectedValues().some((item) => this.isEqual(item, value));
  }

  clear(): void {
    if (this.disabled() || this.readonly()) {
      return;
    }

    this.value.set((this.multiple() ? [] : null) as SelectValue<T, M>);

    if (this.opened() && !this.multiple()) {
      this.close();
    }
  }

  clearFromTrigger(): void {
    this.clear();
    this.triggerBtn()?.nativeElement.focus();
  }

  selectAll(): void {
    if (!this.multiple() || this.disabled() || this.readonly()) {
      return;
    }

    const toAdd = this.filteredOptions()
      .filter((option) => !option.disabled && !this.isSelected(option.value))
      .map((option) => option.value);

    this.value.set([...this.selectedValues(), ...toAdd] as SelectValue<T, M>);
  }

  // ============================================================
  // Search & Navigation
  // ============================================================

  onOptionMouseEnter(index: number): void {
    if (!this.isKeyboardNavigating) {
      this.activeIndex.set(index);
    }
  }

  onMouseMove(): void {
    this.isKeyboardNavigating = false;
  }

  onSearch(value: string): void {
    this.searchTerm.set(value);
    this.activeIndex.set(this.findNextEnabledIndex(-1, 1));

    if (this.remoteSearch()) {
      this.searchSubject.next(value);
    }
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.opened()) {
      this.onPanelKeydown(event);
      return;
    }

    switch (event.key) {
      case 'Enter':
      case ' ':
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        this.open();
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
        this.isKeyboardNavigating = true;
        this.activeIndex.set(this.findNextEnabledIndex(-1, 1));
        this.scrollToActive();
        break;

      case 'End':
        event.preventDefault();
        this.isKeyboardNavigating = true;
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
    this.isKeyboardNavigating = true;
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

  onDocumentClick(event: MouseEvent): void {
    if (!this.opened()) {
      return;
    }

    const clickedInside = event.composedPath().includes(this.elementRef.nativeElement);
    if (!clickedInside) {
      this.close(false);
    }
  }

  private isEqual(a: T, b: T): boolean {
    return this.compareWith()(a, b);
  }
}
