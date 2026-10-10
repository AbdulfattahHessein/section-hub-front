import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SearchClearDirective } from '../../shared/search-clear/search-clear.directive';
import { ThemeCardComponent } from './theme-card.component';
import { BUILTIN_THEMES } from './theme.registry';
import { ThemeService } from './theme.service';

/**
 * Theme picker dropdown: a mini-preview card for every
 * registered DaisyUI theme (stock or SectionHub's own)
 * plus a search box.
 */
@Component({
  selector: 'app-theme-picker',
  imports: [TranslatePipe, ThemeCardComponent, SearchClearDirective],
  templateUrl: './theme-picker.component.html',
})
export class ThemePickerComponent {
  protected readonly theme = inject(ThemeService);

  /** SectionHub's own pair (always pinned on top). */
  protected readonly brandThemes = BUILTIN_THEMES.slice(0, 2);

  /** Stock DaisyUI themes. */
  protected readonly stockThemes = BUILTIN_THEMES.slice(2);

  protected readonly query = signal('');

  protected readonly brandFiltered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.brandThemes;
    return this.brandThemes.filter((t) => t.name.includes(q));
  });

  protected readonly stockFiltered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.stockThemes;
    return this.stockThemes.filter((t) => t.name.includes(q));
  });

  select(name: string) {
    this.theme.setTheme(name);
    // daisyUI dropdowns close when nothing inside them is focused.
    (document.activeElement as HTMLElement | null)?.blur();
  }

  trackName(_: number, item: { name: string }) {
    return item.name;
  }
}
