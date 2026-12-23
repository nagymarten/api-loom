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

describe('DrawerMenuComponent renaming what is open', () => {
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
      components: { schemas: { 'Map«string,int»': {}, Order: {} } },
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
  const renameModel = (newName: string) => {
    component.openRenameModelDialog('Map«string,int»');
    component.newModelNameInput = newName;
    component.renamedModel();
    return settledUrl();
  };
  const renamePath = () => {
    component.openRenamePathDialog('/a/{id}');
    component.newPathNameInput = '/b/{id}';
    component.renamedPath();
    return settledUrl();
  };
  const urlOf = (page: string[]) => router.createUrlTree(page).toString();

  it('follows the open model, also with a comma in its name', async () => {
    await router.navigate(['/schemas', 'Map«string,int»']);

    expect(await renameModel('StringMap')).toBe('/schemas/StringMap');
  });

  it('stays on the open model when another one is renamed', async () => {
    await router.navigate(['/schemas', 'Order']);

    expect(await renameModel('StringMap')).toBe('/schemas/Order');
  });

  it('follows the open path and keeps the method', async () => {
    await router.navigate(['/path', '/a/{id}', 'post']);

    expect(await renamePath()).toBe(urlOf(['/path', '/b/{id}', 'post']));
  });

  it('stays on the open page when its path is not the renamed one', async () => {
    await router.navigate(['/path', '/other', 'get']);

    expect(await renamePath()).toBe(urlOf(['/path', '/other', 'get']));
  });
});
