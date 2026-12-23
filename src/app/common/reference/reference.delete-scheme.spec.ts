import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ExtendedSwaggerSpec } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent deleting a security scheme', () => {
  let component: ReferenceComponent;
  let apiData: ApiDataService;

  const schemes = { key: { type: 'apiKey', name: 'k', in: 'header' } };
  const required = [{ key: [] }];

  const open = (parts: object) => {
    const spec = {
      openapi: '3.1.0',
      info: { title: 't', version: '1' },
      paths: {},
      components: { securitySchemes: schemes },
      ...parts,
    } as ExtendedSwaggerSpec;
    apiData.storeSwaggerSpec('Shop', spec);
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.fetchReference();
    return structuredClone(spec);
  };
  const stored = () => apiData.getSwaggerSpecByKey('Shop')!;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
  });

  afterEach(() => localStorage.clear());

  const users: [string, object, string][] = [
    ['global security', { security: required }, 'security'],
    [
      'an operation',
      { paths: { '/a': { get: { security: [{}, { key: [] }] } } } },
      'paths › /a › get › security',
    ],
    [
      'a webhook',
      { webhooks: { ping: { post: { security: required } } } },
      'webhooks › ping › post › security',
    ],
  ];

  users.forEach(([where, parts, place]) => {
    it(`keeps a scheme that ${where} requires, and changes nothing`, () => {
      const before = open(parts);

      component.deleteSecurityScheme('key');

      expect(stored()).toEqual(before);
      expect(component.schemeInUse).toEqual({ key: 'key', places: place });
    });
  });

  it('deletes a scheme nothing requires', () => {
    open({
      security: [{ other: [] }, {}],
      paths: { '/a': { get: { security: [] } } },
      components: {
        securitySchemes: { ...schemes },
        schemas: { S: { properties: { security: { type: 'string' } } } },
      },
    });

    component.deleteSecurityScheme('key');

    expect(stored().components!.securitySchemes).toEqual({});
    expect(stored().security).toEqual([{ other: [] }, {}]);
    expect(component.schemeInUse).toBeNull();
  });

  it('drops the warning once the requirement is removed', () => {
    open({ security: [{ key: [] }] });
    component.deleteSecurityScheme('key');

    component.deleteSecurity(component.selectedExtensions.security![0], 'key');
    expect(component.schemeInUse).toBeNull();

    component.deleteSecurityScheme('key');
    expect(stored().components!.securitySchemes).toEqual({});
  });
});
