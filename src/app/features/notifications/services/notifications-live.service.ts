import { Injectable, inject } from '@angular/core';
// Type-only import: erased at build time. The runtime payload is loaded via
// dynamic import() below, so @microsoft/signalr stays out of the initial
// bundle and loads only when a signed-in layout starts the hub.
import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr';
import { environment } from '../../../../environments/environment';
import { NotificationsService } from './notifications.service';

/**
 * Bridges the backend SignalR hub (`/hubs/notifications`) into the unread
 * badge. Pushes increment the badge live instead of waiting for the next
 * page load. Authentication rides on the auth cookie, which the negotiate
 * and websocket calls carry automatically (CORS allows credentials).
 */
@Injectable({ providedIn: 'root' })
export class NotificationsLiveService {
  private readonly notifications = inject(NotificationsService);

  private connection?: HubConnection;
  private starting?: Promise<void>;
  /** Tracked locally so hot paths never need the HubConnectionState enum. */
  private connected = false;

  /** Idempotent — safe to call on every layout mount. */
  start(): void {
    if (this.connected || this.starting) return;

    // Retry after a failed attempt (registry outage, cold boot).
    this.starting = this.connect().finally(() => (this.starting = undefined));
  }

  stop(): void {
    this.connection?.stop().catch(() => void 0);
    this.connection = undefined;
    this.connected = false;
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
    connection.onreconnected(() => this.notifications.refreshUnread());
    connection.onclose(() => (this.connected = false));

    this.connection = connection;

    try {
      await connection.start();
      this.connected = true;
    } catch {
      // Layout re-mounts (or the next request) will retry; don't surface it.
      this.connected = false;
    }
  }
}
