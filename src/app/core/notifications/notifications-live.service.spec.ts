import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationsLiveService } from './notifications-live.service';
import { NotificationsService } from './notifications.service';

/** Stand-in for the hub, so the handshake outcome can be scripted per test. */
const hub = vi.hoisted(() => ({
  start: vi.fn<() => Promise<void>>(),
  stop: vi.fn(() => Promise.resolve()),
  handlers: new Map<string, () => void>(),
  connections: 0,
}));

vi.mock('@microsoft/signalr', () => {
  class Connection {
    on(name: string, cb: () => void) {
      hub.handlers.set(name, cb);
      return this;
    }
    onreconnecting(cb: () => void) {
      hub.handlers.set('reconnecting', cb);
      return this;
    }
    onreconnected(cb: () => void) {
      hub.handlers.set('reconnected', cb);
      return this;
    }
    onclose(cb: () => void) {
      hub.handlers.set('close', cb);
      return this;
    }
    start = () => hub.start();
    stop = () => hub.stop();
  }

  class HubConnectionBuilder {
    withUrl() {
      return this;
    }
    withAutomaticReconnect() {
      return this;
    }
    configureLogging() {
      return this;
    }
    build() {
      hub.connections++;
      return new Connection();
    }
  }

  return { HubConnectionBuilder, LogLevel: { Warning: 3 } };
});

/** Let the fire-and-forget handshake settle. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe('NotificationsLiveService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hub.start.mockReset();
    hub.stop.mockReset();
    hub.handlers.clear();
    hub.connections = 0;

    TestBed.configureTestingModule({
      providers: [
        {
          provide: NotificationsService,
          useValue: { unreadCount: signal(0), refreshUnread: () => void 0 },
        },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('reports live once the handshake succeeds', async () => {
    hub.start.mockResolvedValue(undefined);
    const service = TestBed.inject(NotificationsLiveService);

    service.start();
    await settle();

    expect(service.state()).toBe('live');
  });

  it('reports offline and keeps retrying when the handshake is rejected', async () => {
    // A throttled or down endpoint: the first attempt fails, the retry lands.
    hub.start.mockRejectedValueOnce(new Error('429')).mockResolvedValue(undefined);
    const service = TestBed.inject(NotificationsLiveService);

    service.start();
    await settle();

    expect(service.state()).toBe('offline');
    expect(hub.connections).toBe(1);

    await vi.advanceTimersByTimeAsync(30_000);

    expect(hub.connections).toBe(2);
    expect(service.state()).toBe('live');
  });

  it('goes offline and retries when an established connection drops', async () => {
    hub.start.mockResolvedValue(undefined);
    const service = TestBed.inject(NotificationsLiveService);

    service.start();
    await settle();
    hub.handlers.get('close')!();

    expect(service.state()).toBe('offline');

    await vi.advanceTimersByTimeAsync(30_000);

    expect(hub.connections).toBe(2);
  });

  it('stops retrying once the layout unmounts', async () => {
    hub.start.mockRejectedValue(new Error('down'));
    const service = TestBed.inject(NotificationsLiveService);

    service.start();
    await settle();
    expect(service.state()).toBe('offline');

    service.stop();
    expect(service.state()).toBe('idle');

    await vi.advanceTimersByTimeAsync(120_000);

    expect(hub.connections).toBe(1);
  });
});
