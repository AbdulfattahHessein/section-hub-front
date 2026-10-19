import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ViewSwitchComponent } from './view-switch.component';

/** Boots the component against a stubbed breakpoint observer. */
function create(isMobile: boolean) {
  TestBed.configureTestingModule({
    providers: [
      provideTranslateService(),
      {
        provide: BreakpointObserver,
        useValue: { observe: () => of({ matches: isMobile, breakpoints: {} }) },
      },
    ],
  });

  return TestBed.createComponent(ViewSwitchComponent).componentInstance;
}

describe('ViewSwitchComponent', () => {
  it('shows the table above the breakpoint in auto mode', () => {
    expect(create(false).effective()).toBe('table');
  });

  it('shows cards below the breakpoint in auto mode', () => {
    expect(create(true).effective()).toBe('cards');
  });

  it('keeps an explicit choice whatever the screen size', () => {
    const component = create(true);

    component.mode.set('table');
    expect(component.effective()).toBe('table');

    component.mode.set('cards');
    expect(component.effective()).toBe('cards');
  });
});
