import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ApiDataService } from '../../../services/api-data.service';
import { DrawerMenuComponent } from './drawer-menu.component';

describe('DrawerMenuComponent after a change in another tab', () => {
  const documentWith = (path: string, model: string) => ({
    openapi: '3.0.0',
    paths: { [path]: { get: {} } },
    components: { schemas: { [model]: {} } },
  });

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('lists the documents and the content of the open one', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Keycloak, useValue: { loadUserProfile: async () => ({}) } },
        {
          provide: TranslateService,
          useValue: {
            setDefaultLang: () => undefined,
            use: () => undefined,
            stream: () => of({}),
            instant: (key: string) => key,
          },
        },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', documentWith('/a', 'Cat'));
    apiData.setSelectedSwaggerSpec('Shop');
    const component = TestBed.runInInjectionContext(
      () => new DrawerMenuComponent(),
    );
    await component.ngOnInit();
    expect(Object.keys(component.paths)).toEqual(['/a']);

    const stored = { Shop: documentWith('/b', 'Dog'), New: { paths: {} } };
    localStorage.setItem('swaggerSpecs', JSON.stringify(stored));
    window.dispatchEvent(new StorageEvent('storage', { key: 'swaggerSpecs' }));
    expect(component.swaggerKeys).toEqual(['Shop', 'New']);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(Object.keys(component.paths)).toEqual(['/b']);
    expect(component.models.map(({ name }) => name)).toEqual(['Dog']);
  });
});
