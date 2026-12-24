import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DrawerMenuComponent } from './drawer-menu.component';
import { ApiDataService } from '../../../services/api-data.service';

describe('DrawerMenuComponent createNewOpenApi', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;
  let toast: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    toast = jasmine.createSpy('add');
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: TranslateService, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: MessageService, useValue: { add: toast } },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    component.newOpenApiTitle = 'Shop';
  });

  afterEach(() => localStorage.clear());

  const create = (version: 'v3.1' | 'v3.0' | 'v2.0') => {
    component.createNewOpenApi(version);
    return apiData.getSwaggerSpecByKey('Shop')!;
  };

  it('keeps a stored document when its title is entered again with spaces', () => {
    component.newOpenApiTitle = 'Shop ';
    component.confirmCreateNewOpenApi();
    const mine = apiData.getSwaggerSpecByKey('Shop')!;
    mine.paths['/mine'] = {};
    apiData.storeSwaggerSpec('Shop', mine);

    component.newOpenApiTitle = ' Shop ';
    component.confirmCreateNewOpenApi();

    expect(Object.keys(apiData.getAllSwaggerSpecs())).toEqual(['Shop']);
    expect(apiData.getSwaggerSpecByKey('Shop')!.paths['/mine']).toEqual({});
    expect(toast.calls.allArgs().map(([message]) => message.summary)).toEqual([
      'Created',
      'Duplicate Title',
    ]);
  });

  for (const [version, openapi] of [
    ['v3.1', '3.1.0'],
    ['v3.0', '3.0.0'],
  ] as const) {
    it(`stores an OpenAPI ${openapi} document for ${version}`, () => {
      const spec = create(version);

      expect(spec.openapi).toBe(openapi);
      expect(spec.info?.title).toBe('Shop');
      expect(spec.servers).toEqual([{ url: 'http://localhost:3000' }]);
      expect(spec.paths['/users/{userId}']['parameters']).toEqual([
        jasmine.objectContaining({ schema: { type: 'integer' } }),
      ] as never);
      expect(Object.keys(spec.components!.schemas!)).toEqual(['User']);
    });
  }

  it('reports success only for a document that was stored', () => {
    const toasts: string[] = [];
    const messages = TestBed.inject(MessageService);
    messages.add = ({ severity }) => void toasts.push(severity!);
    spyOn(Storage.prototype, 'setItem').and.throwError('QuotaExceededError');
    component.isAddNewRefDialogVisible = true;

    component.confirmCreateNewOpenApi();

    expect(toasts).toEqual([]);
    expect(component.isAddNewRefDialogVisible).toBeTrue();
  });

  it('stores a Swagger 2.0 document for v2.0', () => {
    const spec = create('v2.0');

    expect(spec.swagger).toBe('2.0');
    expect(spec.openapi).toBeUndefined();
    expect(spec.info?.title).toBe('Shop');
    expect(spec.host).toBe('localhost:3000');
    expect(spec.schemes).toEqual(['http']);
    expect(spec.paths['/users/{userId}']['parameters']).toEqual([
      {
        type: 'integer',
        name: 'userId',
        in: 'path',
        required: true,
        description: 'Id of an existing user.',
      },
    ] as never);
    expect(spec.paths['/users/{userId}']['get'].responses).toEqual({
      '200': { description: 'User Found' },
    });
    expect(Object.keys(spec.definitions!)).toEqual(['User']);
    expect(spec.components).toBeUndefined();
    expect(spec.servers).toBeUndefined();
  });
});
