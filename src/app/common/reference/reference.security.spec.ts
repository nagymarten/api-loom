import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ExtendedSwaggerSpec, OAuthFlow } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

const flow: OAuthFlow = { tokenUrl: 'https://t', scopes: { read: 'Read' } };

const spec = (): ExtendedSwaggerSpec => ({
  openapi: '3.0.0',
  info: { title: 't', version: '1' },
  security: [{ old: ['read'], key: [] }],
  paths: {
    '/a': { get: { security: [{}, { old: [] }] }, summary: 'x' as never },
  },
  components: {
    securitySchemes: {
      old: { type: 'oauth2', flows: { clientCredentials: flow } },
      key: { type: 'apiKey', name: 'k', in: 'header' },
    },
  },
});

describe('ReferenceComponent security edits', () => {
  let component: ReferenceComponent;
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', spec());
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.fetchReference();
  });

  afterEach(() => localStorage.clear());

  const stored = () => apiData.getSwaggerSpecByKey('Shop')!;
  const rename = (value: string, oldKey: string) => {
    const target = { value };
    component.renameSecuritySchemeKeyFromEvent(
      { target } as unknown as Event,
      oldKey,
    );
    return target;
  };

  it('keeps a filled flow when another one is added', () => {
    component.setSecuritySchemeFlows('old', ['clientCredentials', 'password']);

    const flows = stored().components!.securitySchemes!['old'].flows!;
    expect(flows['clientCredentials']).toEqual(flow);
    expect(Object.keys(flows)).toEqual(['clientCredentials', 'password']);
  });

  it('renames the scheme in the requirements too', () => {
    rename('oauth', 'old');

    expect(Object.keys(stored().components!.securitySchemes!)).toEqual([
      'oauth',
      'key',
    ]);
    expect(stored().security).toEqual([{ oauth: ['read'], key: [] }]);
    expect(stored().paths['/a']['get'].security).toEqual([{}, { oauth: [] }]);
  });

  it('does not overwrite a scheme that has the new name', () => {
    const input = rename('key', 'old');

    expect(stored()).toEqual(spec());
    expect(input.value).toBe('old');
  });
});
