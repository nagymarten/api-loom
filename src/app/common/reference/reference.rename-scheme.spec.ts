import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ExtendedSwaggerSpec } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

const operation = (key: string, more = {}) => ({
  post: { security: [{ [key]: ['read'] }, {}], ...more },
});

const spec = (key: string) =>
  ({
    openapi: '3.1.0',
    info: { title: 't', version: '1' },
    paths: {
      '/a': operation(key, {
        callbacks: {
          done: {
            '{$url}': operation(key, {
              callbacks: { nested: { '{$url}': operation(key) } },
            }),
          },
          shared: { $ref: '#/components/callbacks/shared' },
        },
        requestBody: {
          content: { json: { example: { security: [{ old: [] }] } } },
        },
      }),
    },
    webhooks: { ping: operation(key) },
    components: {
      securitySchemes: { [key]: { type: 'apiKey', name: 'k', in: 'header' } },
      callbacks: { shared: { '{$url}': operation(key) } },
      pathItems: { item: operation(key) },
    },
  }) as unknown as ExtendedSwaggerSpec;

describe('ReferenceComponent renaming a security scheme', () => {
  afterEach(() => localStorage.clear());

  it('renames it in webhooks and callbacks, and leaves examples alone', () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', spec('old'));
    apiData.setSelectedSwaggerSpec('Shop');
    const component = TestBed.runInInjectionContext(
      () => new ReferenceComponent(),
    );
    component.fetchReference();

    component.renameSecuritySchemeKeyFromEvent(
      { target: { value: 'new' } } as unknown as Event,
      'old',
    );

    expect(apiData.getSwaggerSpecByKey('Shop')!).toEqual(spec('new'));
  });
});
