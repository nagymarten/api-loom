import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ExtendedSwaggerSpec } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent new OAuth flows', () => {
  let component: ReferenceComponent;
  let apiData: ApiDataService;

  const open = (spec: Partial<ExtendedSwaggerSpec>) => {
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
      ...spec,
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.fetchReference();
  };
  const urlFields = (scheme: string) =>
    Object.fromEntries(
      Object.entries(
        apiData.getSwaggerSpecByKey('Shop')!.components!.securitySchemes![scheme]
          .flows!,
      ).map(([type, flow]) => [
        type,
        Object.keys(flow).filter((key) => key !== 'scopes'),
      ]),
    );

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
  });

  afterEach(() => localStorage.clear());

  it('gives each ticked flow only the URLs its type uses', () => {
    open({ components: { securitySchemes: { o: { type: 'oauth2' } } } });

    component.setSecuritySchemeFlows('o', [
      'implicit',
      'password',
      'clientCredentials',
      'authorizationCode',
    ]);

    expect(urlFields('o')).toEqual({
      implicit: ['authorizationUrl'],
      password: ['tokenUrl'],
      clientCredentials: ['tokenUrl'],
      authorizationCode: ['authorizationUrl', 'tokenUrl'],
    });
  });

  it('adds a scheme whose client credentials flow has a token URL only', () => {
    open({});

    component.addSecurityScheme();

    expect(urlFields('securityScheme1')).toEqual({
      clientCredentials: ['tokenUrl'],
    });
  });

  it('does the same for the schemes Global Security creates or fills', () => {
    open({});
    component.addGlobalSecurity();
    expect(urlFields('defaultScheme')).toEqual({
      clientCredentials: ['tokenUrl'],
    });

    open({ components: { securitySchemes: { bare: { type: 'oauth2' } } } });
    component.addGlobalSecurity();
    expect(urlFields('bare')).toEqual({ clientCredentials: ['tokenUrl'] });
  });
});
