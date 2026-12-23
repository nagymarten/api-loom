import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent on a document without security schemes', () => {
  let component: ReferenceComponent;
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
      components: { schemas: {} },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.fetchReference();
  });

  afterEach(() => localStorage.clear());

  const components = () => apiData.getSwaggerSpecByKey('Shop')!.components;

  it('does not add an empty securitySchemes', () => {
    component.onReferenceChange(null);

    expect(components()).toEqual({ schemas: {} });
  });

  it('still stores a scheme that is added', () => {
    component.addSecurityScheme();

    expect(Object.keys(components()!.securitySchemes!)).toEqual([
      'securityScheme1',
    ]);
  });
});
