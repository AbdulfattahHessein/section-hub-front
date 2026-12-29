import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { AuthStore } from '../../../../core/auth/auth.store';
import { NotificationSettings } from '../../../../core/notifications/notification.models';
import { NotificationSettingsComponent } from './notification-settings.component';

const stored: NotificationSettings = {
  notifySession: true,
  notifyAttendance: false,
  notifyCurriculum: true,
  notifyGrades: true,
  sendInSystem: true,
  sendViaEmail: true,
  sendViaSms: true,
  emailAvailable: true,
};

describe('NotificationSettingsComponent', () => {
  let http: HttpTestingController;
  let canUpdate: boolean;

  const settingsRequest = (method: string) =>
    http.expectOne(
      (req) => req.url.endsWith('/api/notifications/settings') && req.method === method,
    );

  beforeEach(async () => {
    canUpdate = true;

    await TestBed.configureTestingModule({
      imports: [NotificationSettingsComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: AuthStore, useValue: { has: () => canUpdate } },
        { provide: HotToastService, useValue: { success: () => void 0 } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('shows the stored preferences one switch at a time', () => {
    const fixture = TestBed.createComponent(NotificationSettingsComponent);
    fixture.detectChanges();

    settingsRequest('GET').flush({ message: '', data: stored });
    fixture.detectChanges();

    expect(fixture.componentInstance.settings()).toEqual(stored);
    // Master switch plus the four categories — the unused channels have no switch yet.
    expect(fixture.nativeElement.querySelectorAll('input[type="checkbox"]').length).toBe(5);
  });

  it('sends the whole set back, including the channels it never shows', () => {
    const fixture = TestBed.createComponent(NotificationSettingsComponent);
    fixture.detectChanges();

    settingsRequest('GET').flush({ message: '', data: stored });

    fixture.componentInstance.set('notifyGrades', false);
    fixture.componentInstance.save();

    const request = settingsRequest('PUT');
    expect(request.request.body).toEqual({ ...stored, notifyGrades: false });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(fixture.componentInstance.saving()).toBe(false);
  });

  it('cannot save without the update permission', () => {
    canUpdate = false;

    const fixture = TestBed.createComponent(NotificationSettingsComponent);
    fixture.detectChanges();

    settingsRequest('GET').flush({ message: '', data: stored });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('button')).toBeNull();

    fixture.componentInstance.set('notifyGrades', false);
    fixture.componentInstance.save();

    expect(fixture.componentInstance.saving()).toBe(false);
  });
});
