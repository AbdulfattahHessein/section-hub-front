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
   * Up from the first render. index.html's boot shell is the first paint and this overlay
   * is pixel-identical to it, so the app takes over the same spinner instead of dropping
   * to a blank page for the 200ms the delayed path would wait. The first
   * NavigationEnd/Cancel/Error hides it; later navigations keep the delay below so a fast
   * chunk swap never flickers.
   */
  readonly routing = signal(true);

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
