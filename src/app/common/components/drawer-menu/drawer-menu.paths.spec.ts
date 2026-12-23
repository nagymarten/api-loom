import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ApiDataService } from '../../../services/api-data.service';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('DrawerMenuComponent paths', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;
  let toast: jasmine.Spy;

  const existing = { '/a': { post: { responses: {} } } };

  beforeEach(() => {
    localStorage.clear();
    toast = jasmine.createSpy('add');
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        {
          provide: TranslateService,
          useValue: { instant: (k: string) => k, get: (k: string) => of(k) },
        },
        { provide: Router, useValue: {} },
        { provide: MessageService, useValue: { add: toast } },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: structuredClone(existing),
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    component.visibleAddPath = true;
  });

  afterEach(() => localStorage.clear());

  const stored = () => apiData.getSwaggerSpecByKey('Shop')!.paths;
  const add = (name: string) => {
    component.newPathName = name;
    component.saveNewPath();
  };
  const severities = () => toast.calls.allArgs().map(([m]) => m.severity);

  it('adds a path with a response', () => {
    add('/b');

    expect(stored()['/b']['get'].responses).toEqual({
      '200': { description: 'Successful response' },
    });
    expect(severities()).toEqual(['success']);
    expect(component.visibleAddPath).toBeFalse();
  });

  it('refuses a path without a leading slash', () => {
    add('b');

    expect(stored()).toEqual(existing);
    expect(severities()).toEqual(['warn']);
    expect(component.visibleAddPath).toBeTrue();
  });

  it('only warns about a path that exists', () => {
    component.paths = component.getPaths({ paths: structuredClone(existing) });
    const listed = component.paths;

    add('/a');

    expect(stored()).toEqual(existing);
    expect(component.paths).toEqual(listed);
    expect(severities()).toEqual(['warn']);
  });

  it('does not rename a path to one without a leading slash', () => {
    component.openRenamePathDialog('/a');
    component.newPathNameInput = 'b';

    component.renamedPath();

    expect(stored()).toEqual(existing);
    expect(severities()).toEqual(['warn']);
  });
});
