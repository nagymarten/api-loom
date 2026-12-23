import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { EMPTY } from 'rxjs';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('DrawerMenuComponent theme', () => {
  const root = document.documentElement;
  let component: DrawerMenuComponent;

  beforeEach(() => {
    localStorage.clear();
    root.classList.add('my-app-dark');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Keycloak,
          useValue: { loadUserProfile: () => Promise.resolve({}) },
        },
        {
          provide: TranslateService,
          useValue: {
            setDefaultLang: () => undefined,
            use: () => undefined,
            get: () => EMPTY,
            stream: () => EMPTY,
          },
        },
        { provide: Router, useValue: { events: EMPTY } },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
  });

  afterEach(() => {
    localStorage.clear();
    root.classList.remove('my-app-dark');
  });

  it('starts in the saved light theme', async () => {
    localStorage.setItem('theme', 'light');

    await component.ngOnInit();

    expect(root).not.toHaveClass('my-app-dark');
    expect(component.isDarkMode).toBeFalse();
  });

  it('turns light on the first click when nothing is saved', async () => {
    await component.ngOnInit();
    expect(root).toHaveClass('my-app-dark');

    component.toggleDarkMode();

    expect(root).not.toHaveClass('my-app-dark');
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
