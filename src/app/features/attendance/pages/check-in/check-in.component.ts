import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { AuthStore } from '../../../../core/auth/auth.store';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { CheckInPreview, CheckInResult } from '../../models/attendance.models';
import { CheckInService } from '../../services/check-in.service';

/** Where a scan is remembered while the student signs in, so the scan is not lost. */
export const PENDING_CHECK_IN_KEY = 'sectionhub.checkIn';

/**
 * The page the QR opens. It is the one screen a student reaches without looking for it, so it
 * does one thing: say which session this is, and confirm attendance with a single tap.
 *
 * The route is not behind the auth guard on purpose. A student scanning a code on their phone
 * is usually signed out, and a redirect to /login would lose the code; here the page keeps the
 * token, asks for the sign-in, and the store returns to it afterwards.
 */
@Component({
  selector: 'app-check-in',
  imports: [
    TranslatePipe,
    ButtonDirective,
    Skeleton,
    LocalizedDatePipe,
    ShortTimePipe,
  ],
  templateUrl: './check-in.component.html',
})
export class CheckInComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(CheckInService);
  readonly auth = inject(AuthStore);

  readonly token = signal(this.route.snapshot.paramMap.get('token') ?? '');
  readonly preview = signal<CheckInPreview | null>(null);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly done = signal<CheckInResult | null>(null);
  /** A message from the server (unknown code, and anything else that is not a normal block). */
  readonly errorMessage = signal<string | null>(null);

  readonly needsLogin = computed(() => !this.auth.isLoggedIn());
  readonly blockedKey = computed(() => {
    const reason = this.preview()?.blockedReason;
    return reason ? `checkIn.blocked.${reason}` : null;
  });

  constructor() {
    // The auth interceptor sends a 401 to /login before this page can ask anything, so a
    // student who scans while signed out would lose the scan. Remember it first; the store
    // reads this key after a login and brings them straight back. It is cleared the moment
    // the preview proves we are signed in, so it can never hijack a later login.
    const token = this.token();
    if (token) {
      sessionStorage.setItem(PENDING_CHECK_IN_KEY, `/check-in/${token}`);
    }
    this.start();
  }

  private start() {
    if (!this.auth.initialized()) {
      this.auth.init().subscribe({ next: () => this.load(), error: () => this.load() });
      return;
    }
    this.load();
  }

  private load() {
    const token = this.token();
    if (!this.auth.isLoggedIn() || !token) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.api.preview(token).subscribe({
      next: (preview) => {
        sessionStorage.removeItem(PENDING_CHECK_IN_KEY);
        this.preview.set(preview);
        // A row already standing from a QR confirmation is the answer, not a block.
        if (preview.myStatus && preview.blockedReason === 'alreadyMarked') {
          this.done.set({
            status: preview.myStatus,
            checkedInAt: '',
            courseCode: preview.courseCode,
            sectionNumber: preview.sectionNumber,
          });
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.message ?? null);
        this.loading.set(false);
      },
    });
  }

  confirm() {
    if (this.submitting() || !this.preview()?.canCheckIn) return;

    this.submitting.set(true);
    this.api.submit(this.token()).subscribe({
      next: (result) => {
        this.submitting.set(false);
        this.done.set(result);
        sessionStorage.removeItem(PENDING_CHECK_IN_KEY);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.message ?? null);
        // The row may have moved under us (a TA marked it, the window closed): re-read.
        this.load();
      },
    });
  }

  /** Remember the scan, then sign in; the store comes back here when the login lands. */
  signIn() {
    sessionStorage.setItem(PENDING_CHECK_IN_KEY, `/check-in/${this.token()}`);
    void this.router.navigateByUrl('/login');
  }

  /** When the window closes, in the student's own clock. */
  windowEndsAt() {
    const at = this.preview()?.expiresAt;
    if (!at) return '';
    return new Date(at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  doneTime() {
    const at = this.done()?.checkedInAt;
    if (!at) return '';
    return new Date(at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
}
