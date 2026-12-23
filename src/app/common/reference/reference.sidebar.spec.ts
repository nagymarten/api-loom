import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent while the sidebar changes the document', () => {
  let component: ReferenceComponent;
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({})) },
        },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
    localStorage.clear();
  });

  const addPath = (path: string) => {
    const spec = apiData.getSelectedSwaggerSpecValue()!;
    spec.paths[path] = {};
    apiData.updateSwaggerSpec(spec);
  };

  it('keeps every path that was added when the title is edited', () => {
    addPath('/one');
    addPath('/two');

    component.title = 'new';
    component.onReferenceChange(null);

    const stored = apiData.getSwaggerSpecByKey('Shop')!;
    expect(Object.keys(stored.paths)).toEqual(['/one', '/two']);
    expect(stored.info).toEqual({ title: 'new', version: '1' });
  });
});
