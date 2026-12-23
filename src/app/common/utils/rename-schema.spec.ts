import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DrawerMenuComponent } from '../components/drawer-menu/drawer-menu.component';
import { ApiDataService } from '../../services/api-data.service';
import { ExtendedSwaggerSpec } from '../../models/swagger.types';
import { renameSchema } from './rename-schema';

const spec3 = (): ExtendedSwaggerSpec => ({
  openapi: '3.1.0',
  paths: {
    '/a': {
      get: {
        responses: {
          '200': {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Owner' },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Owner: { type: 'object', description: '#/components/schemas/Owner' },
      Pet: {
        type: 'object',
        properties: {
          owner: { $ref: '#/components/schemas/Owner' },
          ownerId: { $ref: '#/components/schemas/Owner/properties/id' },
          owners: { $ref: '#/components/schemas/OwnerList' },
        },
        discriminator: {
          propertyName: 'kind',
          mapping: { owner: '#/components/schemas/Owner' },
        },
      } as never,
    },
  },
});

describe('renameSchema', () => {
  it('renames the schema in place and updates every reference to it', () => {
    const spec = spec3();

    expect(renameSchema(spec, 'Owner', 'Person')).toBeTrue();

    expect(Object.keys(spec.components!.schemas!)).toEqual(['Person', 'Pet']);
    const json = JSON.stringify(spec);
    expect(json).not.toContain('"$ref":"#/components/schemas/Owner"');
    expect(json).toContain('"$ref":"#/components/schemas/Person/properties/id"');
    expect(json).toContain('"$ref":"#/components/schemas/OwnerList"');
    expect(json).toContain('"owner":"#/components/schemas/Person"');
    expect(spec.components!.schemas!['Person'].description).toBe(
      '#/components/schemas/Owner',
    );
  });

  it('updates Swagger 2.0 definitions and their references', () => {
    const spec: ExtendedSwaggerSpec = {
      swagger: '2.0',
      paths: {},
      definitions: {
        Owner: { type: 'object' },
        Pet: { items: { $ref: '#/definitions/Owner' } },
      },
    };

    expect(renameSchema(spec, 'Owner', 'Person')).toBeTrue();

    expect(spec.definitions!['Pet'].items!.$ref).toBe('#/definitions/Person');
  });

  for (const [label, to] of [
    ['the same', 'Owner'],
    ['an empty', '  '],
    ['a taken', 'Pet'],
  ]) {
    it(`changes nothing for ${label} name`, () => {
      const spec = spec3();

      expect(renameSchema(spec, 'Owner', to)).toBeFalse();

      expect(spec).toEqual(spec3());
    });
  }
});

describe('DrawerMenuComponent renamedModel', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: TranslateService, useValue: { instant: (k: string) => k } },
        { provide: Router, useValue: { url: '/' } },
        { provide: MessageService, useValue: { add: () => undefined } },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', spec3());
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
  });

  afterEach(() => localStorage.clear());

  it('keeps the model when the name is saved unchanged', () => {
    component.openRenameModelDialog('Owner');

    component.renamedModel();

    expect(apiData.getSwaggerSpecByKey('Shop')).toEqual(spec3());
    expect(component.renameModelDialogVisible).toBeFalse();
  });

  it('keeps both models when the new name is taken', () => {
    component.openRenameModelDialog('Owner');
    component.newModelNameInput = 'Pet';

    component.renamedModel();

    expect(apiData.getSwaggerSpecByKey('Shop')).toEqual(spec3());
    expect(component.renameModelDialogVisible).toBeTrue();
  });
});
