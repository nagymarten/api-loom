import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ApiDataService } from '../../../services/api-data.service';
import { DrawerMenuComponent } from './drawer-menu.component';

@Component({ template: '' })
class PageComponent {}

describe('DrawerMenuComponent deleting what is open', () => {
  let component: DrawerMenuComponent;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: PageComponent }]),
        { provide: Keycloak, useValue: {} },
        {
          provide: TranslateService,
          useValue: { instant: (k: string) => k, get: (k: string) => of(k) },
        },
        { provide: MessageService, useValue: { add: () => undefined } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (c: { accept: () => void }) => c.accept() },
        },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: { '/a/{id}': { get: {}, post: {} } },
      components: { schemas: { 'A@b c': {}, Order: {} } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    router = TestBed.inject(Router);
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    component.selectedSwaggerKey = 'Shop';
  });

  afterEach(() => localStorage.clear());

  const settledUrl = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    return router.url;
  };
  const deleteModel = (name: string) => {
    component.selectedModelName = name;
    component.deleteModel();
    return settledUrl();
  };
  const deleteGet = () => {
    component.deleteEndpoint({ key: '/a/{id}' }, { method: 'get' });
    return settledUrl();
  };

  it('goes to the overview when the open model is deleted', async () => {
    await router.navigate(['/schemas', 'A@b c']);

    expect(await deleteModel('A@b c')).toBe('/reference/Shop');
  });

  it('stays on the open model when another one is deleted', async () => {
    await router.navigate(['/schemas', 'Order']);

    expect(await deleteModel('A@b c')).toBe('/schemas/Order');
  });

  it('goes to the overview when the open endpoint is deleted', async () => {
    await router.navigate(['/path', '/a/{id}', 'get']);

    expect(await deleteGet()).toBe('/reference/Shop');
  });

  it('stays on the open endpoint when another one is deleted', async () => {
    await router.navigate(['/path', '/a/{id}', 'post']);
    const url = router.url;

    expect(await deleteGet()).toBe(url);
  });
});
