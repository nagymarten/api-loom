import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { Confirmation, ConfirmationService, MessageService } from 'primeng/api';
import { ApiDataService } from '../../../services/api-data.service';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('DrawerMenuComponent deleting a document', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;
  let confirm: jasmine.Spy<(question: Confirmation) => void>;
  let navigate: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    confirm = jasmine.createSpy('confirm');
    navigate = jasmine.createSpy('navigate');
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        {
          provide: TranslateService,
          useValue: {
            instant: (key: string, values?: { name: string }) =>
              values ? `${key} ${values.name}` : key,
          },
        },
        { provide: Router, useValue: { navigate } },
        { provide: MessageService, useValue: { add: () => undefined } },
        { provide: ConfirmationService, useValue: { confirm } },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', { openapi: '3.0.0', paths: {} });
    apiData.storeSwaggerSpec('Other', { openapi: '3.0.0', paths: {} });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    component.initializeComponentState();
  });

  afterEach(() => localStorage.clear());

  const stored = () => Object.keys(apiData.getAllSwaggerSpecs());

  it('asks first, naming the document', () => {
    component.deleteReference('Other');

    expect(stored()).toEqual(['Shop', 'Other']);
    expect(confirm.calls.mostRecent().args[0].message).toContain('Other');
  });

  it('deletes only that document after a yes', () => {
    component.deleteReference('Other');
    confirm.calls.mostRecent().args[0].accept!();

    expect(stored()).toEqual(['Shop']);
    expect(component.swaggerKeys).toEqual(['Shop']);
    expect(component.selectedSwaggerKey).toBe('Shop');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('opens another document when the open one is deleted', () => {
    component.deleteReference('Shop');
    confirm.calls.mostRecent().args[0].accept!();

    expect(component.selectedSwaggerKey).toBe('Other');
    expect(navigate).toHaveBeenCalledOnceWith(['/reference', 'Other']);
  });
});
