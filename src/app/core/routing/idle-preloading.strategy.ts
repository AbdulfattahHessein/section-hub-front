import { Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { EMPTY, Observable } from 'rxjs';

interface IdleWindow {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
}

/**
 * Preloads lazy route chunks only while the browser is idle (after first paint),
 * and never on a data-saver connection. Routes can opt out with
 * `data: { preload: false }`.
 */
@Injectable({ providedIn: 'root' })
export class IdlePreloadingStrategy implements PreloadingStrategy {
  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (route.data?.['preload'] === false) {
      return EMPTY;
    }

    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean };
      }
    ).connection;
    if (connection?.saveData) {
      return EMPTY;
    }

    const idleWindow = window as Window & IdleWindow;

    return new Observable<unknown>((subscriber) => {
      const run = () => load().subscribe(subscriber);
      let handle: number;

      if (idleWindow.requestIdleCallback) {
        handle = idleWindow.requestIdleCallback(run, { timeout: 4000 });
      } else {
        handle = window.setTimeout(run, 2000);
      }

      return () => {
        if (idleWindow.cancelIdleCallback) {
          idleWindow.cancelIdleCallback(handle);
        } else {
          window.clearTimeout(handle);
        }
      };
    });
  }
}
