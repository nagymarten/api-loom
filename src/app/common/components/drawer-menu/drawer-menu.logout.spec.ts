import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DrawerMenuComponent } from './drawer-menu.component';
import { ApiDataService } from '../../../services/api-data.service';

describe('DrawerMenuComponent logOut', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('keeps the stored documents and leaves none of them open', () => {
    const logout = jasmine.createSpy('logout');
    const navigate = jasmine.createSpy('navigate');
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: { logout } },
        { provide: TranslateService, useValue: {} },
        { provide: Router, useValue: { navigate } },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    const component = TestBed.runInInjectionContext(
      () => new DrawerMenuComponent(),
    );
    const spec = { openapi: '3.0.0', paths: {} };
    apiData.storeSwaggerSpec('Shop', spec);
    apiData.setSelectedSwaggerSpec('Shop');

    component.logOut();

    expect(apiData.getAllSwaggerSpecs()).toEqual({ Shop: spec });
    expect(apiData.getSelectedSwaggerKey()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(logout).toHaveBeenCalled();
  });
});
