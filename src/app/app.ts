import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * The shell around every route.
 *
 * A cold load used to show white: the app booted, the router had nothing to
 * render yet while the route's chunk downloaded, and there was nothing on screen
 * to say the site was alive. The overlay below covers exactly that window — the
 * first navigation and any lazy chunk slow enough to be noticed — and nothing
 * else, so ordinary fast navigation never flashes a spinner.
 */
@Component({
  imports: [RouterOutlet, TranslatePipe],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * True only for a navigation the shell has watched start. The index.html boot shell
   * covers the very first paint, so this starts false and can never be left up by a
   * cold load whose initial navigation finished before this component existed.
   */
  readonly routing = signal(false);

  private showTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event instanceof NavigationStart) {
        if (this.showTimer) clearTimeout(this.showTimer);
        // A fast chunk swap should never flicker, so the overlay waits a moment.
        this.showTimer = setTimeout(() => this.routing.set(true), 200);
        return;
      }
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        if (this.showTimer) clearTimeout(this.showTimer);
        this.showTimer = null;
        this.routing.set(false);
      }
    });
  }
}
