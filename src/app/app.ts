import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, Router, RouterOutlet } from '@angular/router';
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

  /** True while a route is being resolved and its chunk is still loading. */
  readonly routing = signal(true);

  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private firstNavigationDone = false;

  constructor() {
    // The initial navigation can finish before this component subscribes, and then no
    // NavigationEnd would ever clear the overlay. If the router already navigated, the
    // screen behind the overlay is ready, so it must not stay up.
    setTimeout(() => {
      if (this.router.navigated && this.routing()) {
        this.firstNavigationDone = true;
        this.routing.set(false);
      }
    });

    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
        this.firstNavigationDone = true;
        if (this.showTimer) clearTimeout(this.showTimer);
        this.showTimer = null;
        this.routing.set(false);
        return;
      }
      // The first route has no screen behind it yet, so it shows at once; later
      // navigations wait a moment so a fast chunk swap never flickers.
      if (!this.firstNavigationDone) {
        this.routing.set(true);
        return;
      }
      if (this.showTimer) clearTimeout(this.showTimer);
      this.showTimer = setTimeout(() => this.routing.set(true), 200);
    });
  }
}
