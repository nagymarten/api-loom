import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { SecurityRequirement } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent removing a global requirement', () => {
  let apiData: ApiDataService;

  const remove = (security: SecurityRequirement[], index: number) => {
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
      security,
    });
    apiData.setSelectedSwaggerSpec('Shop');
    const component = TestBed.runInInjectionContext(
      () => new ReferenceComponent(),
    );
    component.fetchReference();
    const requirement = component.selectedExtensions.security![index];
    component.deleteSecurity(requirement, Object.keys(requirement)[0]);
    return apiData.getSwaggerSpecByKey('Shop')!.security;
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
  });

  afterEach(() => localStorage.clear());

  it('does not leave anonymous access in place of the first one', () => {
    expect(remove([{ a: [] }, { b: [] }], 0)).toEqual([{ b: [] }]);
  });

  it('removes the only one', () => {
    expect(remove([{ a: [] }], 0)).toEqual([]);
  });

  it('keeps the optional-security marker', () => {
    expect(remove([{}, { a: [] }], 1)).toEqual([{}]);
  });

  it('keeps the other scheme of a combined requirement', () => {
    expect(remove([{ a: [], b: [] }], 0)).toEqual([{ b: [] }]);
  });
});
