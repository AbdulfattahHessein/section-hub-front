import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { ThemeInfo } from './theme.registry';

/**
 * One theme preview card: a tiny mock window rendered with the
 * theme's own colors (title bar, brand button, text lines) so
 * the palette is visible before picking it.
 */
@Component({
  selector: 'app-theme-card',
  standalone: true,
  imports: [],
  templateUrl: './theme-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeCardComponent {
  readonly item = input.required<ThemeInfo>();
  readonly active = input(false);
  readonly pick = output<Event>();

  onPick(event: Event) {
    this.pick.emit(event);
  }
}
