import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ApiDataService } from '../../../services/api-data.service';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('DrawerMenuComponent add model', () => {
  let component: DrawerMenuComponent;
  let navigate: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    navigate = jasmine.createSpy('navigate');
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        {
          provide: TranslateService,
          useValue: { instant: (k: string) => k, get: (k: string) => of(k) },
        },
        { provide: Router, useValue: { navigate } },
        { provide: MessageService, useValue: { add: () => undefined } },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {},
      components: { schemas: { User: { type: 'object' } } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
  });

  afterEach(() => localStorage.clear());

  const add = (name: string) => {
    component.newModelName = name;
    component.saveAndNavigate();
  };

  it('opens the model it added', () => {
    add(' Order ');

    expect(navigate).toHaveBeenCalledOnceWith(['/schemas', 'Order']);
  });

  it('stays put when the name is empty or taken', () => {
    add('  ');
    add('User');

    expect(navigate).not.toHaveBeenCalled();
  });
});
