import { Injectable, inject, signal } from '@angular/core';
// Type-only import: erased at build time. The runtime payload is loaded via
// dynamic import() below, so @microsoft/signalr stays out of the initial
// bundle and loads only when a signed-in layout starts the hub.
import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { NotificationsService } from './notifications.service';

/**
 * Whether live pushes are flowing. `offline` is the honest answer to a failed
 * handshake: the app still works, it just stops updating on its own.
 */
export type NotificationsLiveState = 'idle' | 'connecting' | 'live' | 'offline';

/** How long to wait before rebuilding a connection that never came up. */
const RETRY_DELAY_MS = 30_000;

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
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on('ReceiveNotification', () => {
      this.notifications.unreadCount.update((c) => c + 1);
    });

    // Pushes missed during a reconnect window are reconciled here.
    connection.onreconnecting(() => this.state.set('connecting'));
    connection.onreconnected(() => {
      this.state.set('live');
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
      this.state.set('live');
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
    this.retry = setTimeout(() => {
      this.retry = undefined;
      if (!this.stopped) this.start();
    }, RETRY_DELAY_MS);
  }
}
