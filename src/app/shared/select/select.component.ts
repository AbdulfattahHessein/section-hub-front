import type { ConnectedPosition } from '@angular/cdk/overlay';
import { CdkConnectedOverlay, Overlay, OverlayModule } from '@angular/cdk/overlay';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  computed,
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
  /** Optional i18n key — rendered instead of the label when present (reacts to language change). */
  labelKey?: string;
  /** Params forwarded to labelKey through the translate pipe (e.g. dynamic names). */
  labelParams?: Record<string, string | number>;
  disabled?: boolean;
}

/** Value shape: single `T | null`, or `T[]` in multiple mode. */
export type SelectValue<T, M extends boolean = false> = M extends true ? T[] : T | null;

/** Select size (defaults to md). */
export type SelectSize = 'xs' | 'sm' | 'md';

let nextSelectId = 0;

/**
 * Select built on `@angular/aria` primitives: `ngCombobox` owns the trigger and the
 * expanded state, `ngListbox`/`ngOption` own navigation, selection, typeahead and
 * `aria-activedescendant`. The panel itself is still rendered through a CDK overlay so
 * it can escape the clipping of a modal body.
 */
@Component({
  selector: 'app-select',
  standalone: true,
  imports: [TranslatePipe, OverlayModule, Combobox, ComboboxPopup, ComboboxWidget, Listbox, Option],
  templateUrl: './select.component.html',
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectComponent<T, M extends boolean = false> implements FormValueControl<
  SelectValue<T, M>
> {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly searchSubject = new Subject<string>();

  /** Unique id prefix for aria relationships (label / control / listbox / options). */
  private readonly uid = `app-select-${nextSelectId++}`;
  readonly labelId = `${this.uid}-label`;
  readonly controlId = `${this.uid}-control`;
  readonly listboxId = `${this.uid}-listbox`;

  // ============================================================
  // Template References
  // ============================================================

  readonly triggerBtn = viewChild<ElementRef<HTMLElement>>('triggerBtn');
  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly overlayDir = viewChild(CdkConnectedOverlay);
  /** The aria listbox, needed only to bridge keys typed in the search field. */
  readonly listbox = viewChild<Listbox<T>>(Listbox);

  // ============================================================
  // Signal Forms
  // ============================================================

  // M is inferred from `multiple` only (NoInfer stops inference from `value`).
  // Write [multiple]="false" explicitly so value stays `T | null`.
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
  readonly maxVisibleTags = input(1);
  readonly compareWith = input<(a: T, b: T) => boolean>((a, b) => Object.is(a, b));

  readonly remoteSearch = input(false);
  readonly debounceTimeMs = input(300);
  readonly searchChange = output<string>();

  // ============================================================
  // Internal State
  // ============================================================

  /** Set when the panel is closed on purpose, so focus returns after the overlay is gone. */
  private restoreFocusAfterDetach = false;

  /** Owned by `ngCombobox` through `[expanded]` / `(expandedChange)`. */
  readonly opened = signal(false);
  readonly overlayWidth = signal(0);
  readonly searchTerm = signal('');

  private readonly overlayScrollStrategy = inject(Overlay).scrollStrategies.reposition();

  /** Below or above (CDK flips automatically by available space). */
  readonly overlayPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 4,
    },
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: -4,
    },
  ];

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
    // Capture phase: the modal box stops propagation of its inner clicks, so a
    // bubble-phase listener never sees them. Capture runs first.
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
      // Fallback when the value was set before options arrive from the API
      return found ?? { value, label: String(value) };
    });
  });

  readonly hasValue = computed(() => this.selectedValues().length > 0);

  readonly selectedCount = computed(() => this.selectedValues().length);

  readonly visibleSelectedOptions = computed(() => {
    const limit = this.maxVisibleTags();
    if (limit <= 0) {
      // 0 or negative means show all
      return this.selectedOptions();
    }
    return this.selectedOptions().slice(0, limit);
  });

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

  optionId(index: number): string {
    return `${this.uid}-option-${index}`;
  }

  // ============================================================
  // Dropdown Lifecycle
  // ============================================================

  /** `(expandedChange)` from the combobox: Escape, outside click and trigger clicks all land here. */
  setOpen(open: boolean): void {
    if (open) {
      this.open();
    } else {
      this.close();
    }
  }

  open(): void {
    if (this.disabled() || this.readonly() || this.opened()) {
      return;
    }

    this.opened.set(true);
    this.overlayWidth.set(this.triggerBtn()?.nativeElement.offsetWidth ?? 0);
  }

  /** Overlay attached — pin its width to the field width and focus inside the panel after render. */
  onOverlayAttached(): void {
    const width = this.triggerBtn()?.nativeElement.offsetWidth ?? 0;
    this.overlayWidth.set(width);
    // Directly on the pane: more reliable than the width input alone.
    const pane = this.overlayDir()?.overlayRef?.overlayElement as HTMLElement | undefined;
    if (pane) {
      pane.style.width = `${width}px`;
    }
    queueMicrotask(() => {
      if (this.searchable()) {
        this.searchInput()?.nativeElement.focus();
      }
      this.activateFirstEnabledOption();
    });
  }

  close(): void {
    if (!this.opened()) {
      return;
    }

    const focusIsOurs = this.focusIsInside();
    const hadSearchTerm = this.searchTerm() !== '';

    this.opened.set(false);
    this.searchTerm.set('');

    if (this.remoteSearch() && hadSearchTerm) {
      this.searchSubject.next('');
    }

    this.touch.emit();

    // Only pull focus back when it was ours (option click, Escape, tag removal);
    // an outside click must keep focus where the user put it.
    if (focusIsOurs) {
      this.triggerBtn()?.nativeElement.focus();
      this.restoreFocusAfterDetach = true;
    }
  }

  /**
   * The overlay tears down after this; inside a native `<dialog>` the focus trap then
   * jumps to the first field, so return focus to the trigger once the panel is gone.
   */
  onOverlayDetached(): void {
    if (!this.restoreFocusAfterDetach) {
      return;
    }

    this.restoreFocusAfterDetach = false;
    const trigger = this.triggerBtn()?.nativeElement;
    if (!trigger) {
      return;
    }

    trigger.focus();
  }

  // ============================================================
  // Selection
  // ============================================================

  /** Single click path coming from the listbox; `value` stays the source of truth. */
  onListboxValue(values: T[]): void {
    if (this.multiple()) {
      this.value.set(values as SelectValue<T, M>);
      this.touch.emit();
      return;
    }

    // Single mode: aria may report an empty array when the selected row is re-activated.
    if (!values.length) {
      this.close();
      return;
    }

    this.value.set(values[values.length - 1] as SelectValue<T, M>);
    this.touch.emit();
    this.close();
  }

  selectOption(option: SelectOption<T>): void {
    if (option.disabled || this.disabled() || this.readonly()) {
      return;
    }

    if (this.multiple()) {
      this.toggleMultiple(option.value);
      return;
    }

    this.value.set(option.value as SelectValue<T, M>);
    this.touch.emit();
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
    this.touch.emit();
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
    this.touch.emit();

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

    const current = this.selectedValues();
    const next = [...current];

    for (const option of this.filteredOptions()) {
      if (!option.disabled && !next.some((value) => this.isEqual(value, option.value))) {
        next.push(option.value);
      }
    }
    this.value.set(next as SelectValue<T, M>);
    this.touch.emit();
  }

  // ============================================================
  // Search
  // ============================================================

  onSearch(value: string): void {
    this.searchTerm.set(value);

    if (this.remoteSearch()) {
      this.searchSubject.next(value);
    }

    // Keep the first match active so screen readers announce it while typing.
    queueMicrotask(() => this.activateFirstEnabledOption());
  }

  /**
   * The search field lives inside the popup but outside the listbox, so the listbox
   * never sees those keys. Only the keys that move or commit the active option are
   * forwarded; Home/End keep their native caret behaviour inside the input.
   */
  onSearchKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveActiveOption(1);
        break;

      case 'ArrowUp':
        event.preventDefault();
        this.moveActiveOption(-1);
        break;

      case 'Enter':
        event.preventDefault();
        this.pickActiveOption();
        break;

      case 'Escape':
        event.preventDefault();
        this.close();
        break;
    }
  }

  private activateFirstEnabledOption(): void {
    const first = this.filteredOptions().findIndex((option) => !option.disabled);
    if (first >= 0) {
      this.listbox()?.gotoIndex(first);
    }
  }

  /** Index of the option the listbox currently reports as active (ids are ours). */
  private activeOptionIndex(): number {
    const activeId = this.listbox()?.activeDescendant();
    if (!activeId) {
      return -1;
    }

    const options = this.filteredOptions();
    for (let index = 0; index < options.length; index++) {
      if (this.optionId(index) === activeId) {
        return index;
      }
    }

    return -1;
  }

  private moveActiveOption(direction: 1 | -1): void {
    const options = this.filteredOptions();
    if (!options.length) {
      return;
    }

    const current = this.activeOptionIndex();
    let next = -1;

    if (direction === 1) {
      for (let index = current + 1; index < options.length; index++) {
        if (!options[index].disabled) {
          next = index;
          break;
        }
      }
    } else {
      for (let index = (current < 0 ? options.length : current) - 1; index >= 0; index--) {
        if (!options[index].disabled) {
          next = index;
          break;
        }
      }
    }

    if (next >= 0) {
      this.listbox()?.gotoIndex(next);
    }
  }

  private pickActiveOption(): void {
    const index = this.activeOptionIndex();
    if (index < 0) {
      return;
    }

    const option = this.filteredOptions()[index];
    if (option) {
      this.selectOption(option);
    }
  }

  // ============================================================
  // Helpers
  // ============================================================

  /**
   * The panel lives in a CDK overlay outside the host, so clicks outside the component
   * and outside the pane close it. aria cannot see the pane as part of the popup.
   */
  private onDocumentClick(event: MouseEvent): void {
    if (!this.opened()) {
      return;
    }

    const target = event.target instanceof Node ? event.target : null;
    if (!target) {
      return;
    }

    const pane = this.overlayDir()?.overlayRef?.overlayElement as HTMLElement | undefined;
    if (this.elementRef.nativeElement.contains(target) || pane?.contains(target)) {
      return;
    }

    this.close();
  }

  private focusIsInside(): boolean {
    const active = this.document.activeElement;
    if (!active) {
      return false;
    }

    const pane = this.overlayDir()?.overlayRef?.overlayElement as HTMLElement | undefined;
    return (
      this.elementRef.nativeElement.contains(active) ||
      (!!pane && pane.contains(active)) ||
      active === this.document.body
    );
  }

  private isEqual(a: T, b: T): boolean {
    return this.compareWith()(a, b);
  }
}
