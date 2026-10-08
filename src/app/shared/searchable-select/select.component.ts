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
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, of, timer } from 'rxjs';
import { debounce, distinctUntilChanged } from 'rxjs/operators';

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

let nextSelectId = 0;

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
  readonly removeText = input('Remove');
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

  /**
   * ذاكرة لكل الـ options اللي ظهرت قبل كده.
   * بتضمن إن الـ labels بتاعة العناصر المختارة تفضل ظاهرة حتى لو
   * الباك إند رجّع قائمة مفلترة مفيهاش العناصر دي.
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
    // إرسال كلمة البحث للباك إند مع Debounce.
    // - الـ debounce بيقرأ debounceTimeMs() وقت الإرسال (مش وقت الـ constructor).
    // - القيمة الفاضية بتتبعت فوراً وبتلغي أي قيمة معلّقة، عشان ما يوصلش نتيجة قديمة.
    this.searchSubject
      .pipe(
        debounce((term) => (term === '' ? of(0) : timer(this.debounceTimeMs()))),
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

  /** العناصر المختارة بترتيب الاختيار، ومحلولة من الذاكرة حتى لو مش في options الحالية. */
  readonly selectedOptions = computed(() => {
    const known = this.knownOptions();

    return this.selectedValues()
      .map((value) => known.find((option) => this.isEqual(option.value, value)))
      .filter((option): option is SelectOption<T> => option !== undefined);
  });

  readonly hasValue = computed(() => this.selectedValues().length > 0);

  readonly selectedCount = computed(() => this.selectedValues().length);

  readonly visibleSelectedOptions = computed(() =>
    this.selectedOptions().slice(0, this.maxVisibleTags()),
  );

  readonly remainingSelectedCount = computed(() =>
    Math.max(0, this.selectedCount() - this.visibleSelectedOptions().length),
  );

  /** هل كل العناصر المتاحة (بعد الفلترة) مختارة؟ */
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

  /**
   * @param restoreFocus إرجاع الفوكس للـ trigger. بنعطّله عند الضغط خارج الـ select
   * عشان ما نسرقش الفوكس من العنصر اللي المستخدم ضغط عليه.
   */
  close(restoreFocus = true): void {
    if (!this.opened()) {
      return;
    }

    const hadSearchTerm = this.searchTerm() !== '';

    this.opened.set(false);
    this.searchTerm.set('');
    this.activeIndex.set(-1);

    // نرجّع القائمة الأصلية من الباك إند فوراً (بدون debounce) لو كان فيه بحث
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

  /** حذف tag من الـ multi-select مع إرجاع الفوكس (لأن زرار الـ × بيتشال من الـ DOM). */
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

    this.value.set(this.multiple() ? [] : null);
  }

  /** زرار المسح جوه الـ trigger (single mode). */
  clearFromTrigger(): void {
    this.clear();
    this.triggerBtn()?.nativeElement.focus();
  }

  /** بيختار العناصر الظاهرة حالياً (بعد الفلترة) ويحافظ على اللي مختار قبل كده. */
  selectAll(): void {
    if (!this.multiple() || this.disabled() || this.readonly()) {
      return;
    }

    const toAdd = this.filteredOptions()
      .filter((option) => !option.disabled && !this.isSelected(option.value))
      .map((option) => option.value);

    this.value.set([...this.selectedValues(), ...toAdd]);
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
    // لو الـ panel مفتوح والفوكس على الـ trigger (مثلاً searchable = false)،
    // نمرر الأزرار لنفس handler الـ panel عشان التنقل بالكيبورد يشتغل.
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
    // الـ search input ليه handler خاص بيه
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

    // composedPath بيتحسب وقت الـ dispatch، فبيفضل صح حتى لو العنصر اتشال من الـ DOM
    // أثناء الـ click (زي زرار × أو العلامة ✓).
    const clickedInside = event.composedPath().includes(this.elementRef.nativeElement);

    if (!clickedInside) {
      this.close(false);
    }
  }

  private isEqual(a: T, b: T): boolean {
    return this.compareWith()(a, b);
  }
}
