import { SimpleChange } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SchemaObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { PathRequestPageComponent } from './path-request-page.component';

describe('PathRequestPageComponent when the document or endpoint changes', () => {
  let component: PathRequestPageComponent;
  let apiData: ApiDataService;

  const json = (schema: SchemaObject) => ({ 'application/json': { schema } });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TranslateService,
          useValue: { instant: (key: string) => key },
        },
        { provide: MessageService, useValue: { add: () => undefined } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (c: { accept: () => void }) => c.accept() },
        },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {
        '/pets': {
          get: {},
          post: {
            requestBody: {
              description: 'Pet',
              content: json({ $ref: '#/components/schemas/Pet' }),
            },
          },
        },
        '/orders': {
          post: {
            requestBody: {
              description: 'Order',
              content: json({ type: 'object', title: 'order' }),
            },
          },
        },
      },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(
      () => new PathRequestPageComponent(),
    );
    open('/pets', 'post');
    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
    localStorage.clear();
  });

  const open = (path: string, method: string) => {
    component.apiPath = path;
    component.method = method;
    component.ngOnChanges({ apiPath: new SimpleChange(null, path, false) });
  };
  const stored = (path: string, method: string) =>
    apiData.getSwaggerSpecByKey('Shop')!.paths[path][method].requestBody;

  it('edits the body of the endpoint that is open now', () => {
    open('/orders', 'post');
    expect(component.description).toBe('Order');

    component.updateSwaggerSpec();

    expect(stored('/orders', 'post')!.content).toEqual(
      json({ type: 'object', title: 'order' }),
    );
  });

  it('adds no body to an endpoint without one', () => {
    open('/pets', 'get');

    component.onDescriptionChange();

    expect(stored('/pets', 'get')).toBeUndefined();
  });

  it('keeps a reference that was renamed elsewhere', () => {
    const spec = apiData.getSelectedSwaggerSpecValue()!;
    const { content } = spec.paths['/pets']['post'].requestBody!;
    content!['application/json'].schema!.$ref = '#/components/schemas/Animal';
    apiData.updateSwaggerSpec(spec);

    component.onSelect('text/plain');

    expect(
      stored('/pets', 'post')!.content!['application/json'].schema!.$ref,
    ).toBe('#/components/schemas/Animal');
  });

  it('keeps the shown schema when the save is its own', () => {
    const shown = component.selectedSchema;

    component.updateSwaggerSpec();

    expect(component.selectedSchema).toBe(shown);
  });
});
