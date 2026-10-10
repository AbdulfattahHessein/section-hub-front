import { DOCUMENT, Inject, Injectable } from '@angular/core';
import { EVENT_MANAGER_PLUGINS, EventManagerPlugin } from '@angular/platform-browser';

/**
 * Debounced DOM events: `(input.debounce400)="..."`, `(input.debounce)="..."`
 * (default 300ms). The handler runs inside NgZone after the quiet period,
 * and pending calls are dropped on destroy.
 *
 * Provided once in app.config.ts — usable in any template, no imports needed.
 */
export const DEBOUNCE_DEFAULT_MS = 300;

@Injectable()
export class DebounceEventPlugin extends EventManagerPlugin {
  constructor(@Inject(DOCUMENT) doc: Document) {
    super(doc);
  }

  override supports(eventName: string): boolean {
    return /(^|\.)debounce(\d+)?$/.test(eventName);
  }

  override addEventListener(
    element: HTMLElement,
    eventName: string,
    handler: (...args: unknown[]) => void,
  ): () => void {
    const dot = eventName.indexOf('.');
    const event = dot === -1 ? eventName : eventName.slice(0, dot);
    const match = /\.debounce(\d+)$/.exec(eventName);
    const time = match?.[1] ? Number.parseInt(match[1], 10) : 300;
    const zone = this.manager.getZone();

    let timeout: ReturnType<typeof setTimeout> | undefined;
    const listener = (e: Event) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => zone.run(() => handler(e)), time);
    };
    element.addEventListener(event, listener);
    return () => {
      clearTimeout(timeout);
      element.removeEventListener(event, listener);
    };
  }
}

export const DEBOUNCE_EVENT_PLUGIN_PROVIDER = {
  provide: EVENT_MANAGER_PLUGINS,
  useClass: DebounceEventPlugin,
  multi: true,
} as const;
