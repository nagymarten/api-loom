import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ExtendedSwaggerSpec } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('DrawerMenuComponent with an empty path', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;

  const get = { responses: { '200': { description: 'ok' } } };
  const paths = { '/pets': null, '/orders': { get, post: null } };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        {
          provide: TranslateService,
          useValue: { instant: (k: string) => k, get: (k: string) => of(k) },
        },
        {
          provide: Router,
          useValue: {
            url: '/',
            parseUrl: () => ({ root: { children: {} } }),
            navigate: () => undefined,
          },
        },
        { provide: MessageService, useValue: { add: () => undefined } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (c: { accept: () => void }) => c.accept() },
        },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Draft', {
      openapi: '3.0.3',
      paths: structuredClone(paths),
    } as unknown as ExtendedSwaggerSpec);
    apiData.setSelectedSwaggerSpec('Draft');
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
  });

  afterEach(() => localStorage.clear());

  const stored = (): unknown => apiData.getSwaggerSpecByKey('Draft')!.paths;

  it('lists the path, leaves out the empty operation and changes nothing', () => {
    component.initializeComponentState();

    expect(component.paths['/pets']).toEqual([]);
    expect(component.paths['/orders'].map(({ method }) => method)).toEqual([
      'get',
    ]);
    expect(stored()).toEqual(paths);
  });

  it('adds an operation to the path', () => {
    component.addOperation('put', '/pets');

    expect(component.paths['/pets'].map(({ method }) => method)).toEqual([
      'put',
    ]);
  });

  it('renames the path', () => {
    component.openRenamePathDialog('/pets');
    component.newPathNameInput = '/animals';

    component.renamedPath();

    expect(stored()).toEqual({ '/orders': paths['/orders'], '/animals': null });
  });

  it('does not rename another path over it', () => {
    component.openRenamePathDialog('/orders');
    component.newPathNameInput = '/pets';

    component.renamedPath();

    expect(stored()).toEqual(paths);
  });

  it('deletes the path', () => {
    component.deletePath({ key: '/pets' });

    expect(stored()).toEqual({ '/orders': paths['/orders'] });
  });
});
