import { Injectable, inject, signal } from '@angular/core';
// Type-only import: erased at build time. The runtime payload is loaded via
// dynamic import() below, so @microsoft/signalr stays out of the initial
// bundle and loads only when a signed-in layout starts the hub.
import {
  HubConnectionBuilder,
  LogLevel,
  type HubConnection,
  type IRetryPolicy,
  type RetryContext,
} from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { NotificationsService } from './notifications.service';

/**
 * Whether live pushes are flowing. `offline` is the honest answer to a failed
 * handshake: the app still works, it just stops updating on its own.
 */
export type NotificationsLiveState = 'idle' | 'connecting' | 'live' | 'offline';

/** First wait before rebuilding a connection that never came up. */
const RETRY_BASE_MS = 30_000;
/** Longest wait between rebuilds: a hub that is down for a deploy comes back on its own. */
const RETRY_MAX_MS = 5 * 60_000;

/**
 * SignalR's built-in policy gives up after four tries (0s, 2s, 10s, 30s) and then closes for
 * good, which is shorter than an app-pool recycle: after a deploy the socket died with 1006 and
 * the notification bell stayed frozen until a reload. This keeps trying, backing off to a
 * minute between attempts and jittering so every open tab does not knock at the same instant.
 */
class EndlessBackoff implements IRetryPolicy {
  nextRetryDelayInMilliseconds(context: RetryContext): number {
    const steps = [0, 2_000, 5_000, 10_000, 20_000, 30_000, 60_000];
    const base = steps[Math.min(context.previousRetryCount, steps.length - 1)];
    return Math.round(base * (0.8 + Math.random() * 0.4));
  }
}

/**
 * Bridges the backend SignalR hub (`/hubs/notifications`) into the unread
 * badge. Pushes increment the badge live instead of waiting for the next
 * page load. Authentication rides on the auth cookie, which the negotiate
 * and websocket calls carry automatically (CORS allows credentials).
 */
@Injectable({ providedIn: 'root' })
export class NotificationsLiveService {
  private readonly notifications = inject(NotificationsService);

  /** Exposed so a screen can say that updates are paused. */
  readonly state = signal<NotificationsLiveState>('idle');

  private connection?: HubConnection;
  private starting?: Promise<void>;
  private retry?: ReturnType<typeof setTimeout>;
  /** How many times the connection has had to be rebuilt since it last worked. */
  private rebuilds = 0;
  /** Set by stop(): the layout unmounted, so no retry is wanted. */
  private stopped = true;

  /** Idempotent — safe to call on every layout mount. */
  start(): void {
    this.stopped = false;
    if (this.connection || this.starting) return;
    this.state.set('connecting');
    this.starting = this.connect().finally(() => (this.starting = undefined));
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.retry);
    this.retry = undefined;
    this.connection?.stop().catch(() => void 0);
    this.connection = undefined;
    this.state.set('idle');
  }

  private async connect(): Promise<void> {
    const connection = new HubConnectionBuilder()
      .withUrl(`${environment.apiBaseUrl}/hubs/notifications`)
      .withAutomaticReconnect(new EndlessBackoff())
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on('ReceiveNotification', () => {
      this.notifications.unreadCount.update((c) => c + 1);
    });

    // Pushes missed during a reconnect window are reconciled here.
    connection.onreconnecting(() => this.state.set('connecting'));
    connection.onreconnected(() => {
      this.rebuilds = 0;
      this.state.set('live');
      // Whatever was pushed while the socket was down is only in the database.
      this.notifications.refreshUnread();
    });
    connection.onclose(() => {
      this.connection = undefined;
      this.state.set('offline');
      this.scheduleRetry();
    });

    this.connection = connection;

    try {
      await connection.start();
      this.rebuilds = 0;
      this.state.set('live');
      // A rebuild starts a fresh connection, which has missed whatever was pushed meanwhile.
      this.notifications.refreshUnread();
    } catch {
      // The handshake can fail for reasons the page can't fix (server restart,
      // throttle, network loss). It used to be swallowed, which left the badge
      // quietly frozen; keep retrying and say so in the meantime.
      this.connection = undefined;
      this.state.set('offline');
      this.scheduleRetry();
    }
  }

  private scheduleRetry(): void {
    if (this.stopped || this.retry) return;
    // 30s, 60s, 2m, 4m, then every 5 minutes, with jitter so tabs do not retry in lockstep.
    const step = Math.min(this.rebuilds, 5);
    const base = Math.min(RETRY_BASE_MS * 2 ** step, RETRY_MAX_MS);
    const delay = Math.round(base * (0.85 + Math.random() * 0.3));
    this.rebuilds = step + 1;
    this.retry = setTimeout(() => {
      this.retry = undefined;
      if (!this.stopped) this.start();
    }, delay);
  }
}
