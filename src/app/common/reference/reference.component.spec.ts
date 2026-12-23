import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ReferenceComponent } from './reference.component';
import { ApiDataService } from '../../services/api-data.service';

describe('ReferenceComponent fetchReference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('reads a Swagger 2.0 document without adding components to it', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', { swagger: '2.0', paths: {} });
    apiData.setSelectedSwaggerSpec('Shop');
    const component = TestBed.runInInjectionContext(
      () => new ReferenceComponent(),
    );

    component.fetchReference();

    expect(component.securitySchemes).toEqual({});
    expect(component.selectedExtensions.components).toBeUndefined();
  });
});
