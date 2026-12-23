import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { SecurityScheme } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent changing the type of a security scheme', () => {
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
  });

  afterEach(() => localStorage.clear());

  const change = (scheme: SecurityScheme, type: string) => {
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
      components: { securitySchemes: { key: scheme } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    const component = TestBed.runInInjectionContext(
      () => new ReferenceComponent(),
    );
    component.fetchReference();
    component.setSecuritySchemeType('key', type);
    return apiData.getSwaggerSpecByKey('Shop')!.components!.securitySchemes![
      'key'
    ];
  };

  const schemes: SecurityScheme[] = [
    { type: 'apiKey', name: 'k', in: 'header' },
    { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    { type: 'oauth2', flows: { password: { tokenUrl: 'https://t' } } },
    { type: 'openIdConnect', openIdConnectUrl: 'https://o' },
  ];

  schemes.forEach((scheme) => {
    it(`drops the fields of ${scheme.type}`, () => {
      const next = scheme.type === 'http' ? 'apiKey' : 'http';

      expect(change({ ...scheme }, next)).toEqual({ type: next });
    });

    it(`changes nothing when ${scheme.type} is picked again`, () => {
      expect(change({ ...scheme }, scheme.type!)).toEqual(scheme);
    });
  });

  it('keeps the description and the extensions', () => {
    const shared = { description: 'd', 'x-k': 1 };

    expect(change({ ...schemes[0], ...shared }, 'http')).toEqual({
      type: 'http',
      ...shared,
    } as SecurityScheme);
  });
});
