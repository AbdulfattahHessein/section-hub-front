import { Service, signal } from '@angular/core';

/**
 * A failure the shell can explain and offer to repeat.
 *
 * A toast cannot carry a button, and a throttle is exactly the kind of answer that is worth one:
 * the request was fine, the server was busy. The interceptor puts the sentence here and the
 * layout draws it above the page.
 *
 * The retry reloads the page rather than repeating the one request. A throttled screen has
 * several calls behind it, and the ones that failed have already given up by the time the button
 * is pressed: re-sending one of them fetches the data into nothing, while a reload asks the page
 * for everything it needs and the screen comes back as it was.
 */
@Service()
export class RequestNoticeStore {
  private readonly noticeSig = signal<{ key: string } | null>(null);

  readonly notice = this.noticeSig.asReadonly();

  show(key: string) {
    this.noticeSig.set({ key });
  }

  clear() {
    this.noticeSig.set(null);
  }

  /** Ask the page for everything again, once the moment has passed. */
  run() {
    this.noticeSig.set(null);
    location.reload();
  }
}
