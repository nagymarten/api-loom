import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import de from '../../../../assets/i18n/de.json';
import en from '../../../../assets/i18n/en.json';
import hu from '../../../../assets/i18n/hu.json';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('Translations', () => {
  const keysOf = (texts: object, prefix = ''): string[] =>
    Object.entries(texts).flatMap(([key, value]) =>
      typeof value === 'object'
        ? keysOf(value, `${prefix}${key}.`)
        : [prefix + key],
    );

  it('have the same keys in every language', () => {
    expect(keysOf(de).sort()).toEqual(keysOf(en).sort());
    expect(keysOf(hu).sort()).toEqual(keysOf(en).sort());
  });

  it('of the right-click menus follow a language switch', () => {
    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    translate.setTranslation('hu', hu);
    translate.use('en');
    const component = TestBed.runInInjectionContext(
      () => new DrawerMenuComponent(),
    );
    component['setupContextMenuItems']();
    expect(component.referencesHeaderMenuItems![0].label).toBe('Add OpenAPI');

    translate.use('hu');

    expect(component.referencesHeaderMenuItems![0].label).toBe(
      'OpenAPI hozzáadása',
    );
  });
});
