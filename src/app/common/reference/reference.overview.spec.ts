import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ExtendedSwaggerSpec } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent overview edits', () => {
  let component: ReferenceComponent;
  let apiData: ApiDataService;

  const open = (spec: ExtendedSwaggerSpec) => {
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', spec);
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.fetchReference();
  };

  const stored = () => apiData.getSwaggerSpecByKey('Shop')!;
  const bare = (): ExtendedSwaggerSpec => ({
    openapi: '3.0.0',
    info: { title: 't', version: '1' },
    paths: {},
  });

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('writes only the edited field', () => {
    open(bare());

    component.title = 'new';
    component.onReferenceChange(null);

    expect(stored()).toEqual({
      ...bare(),
      info: { title: 'new', version: '1' },
    });
  });

  it('removes a field that is cleared', () => {
    open({
      ...bare(),
      info: {
        title: 't',
        version: '1',
        summary: 's',
        contact: { name: 'n' },
        license: { name: 'MIT' },
      },
      'x-internal': true,
    });

    component.summary = '';
    component.contactName = '';
    component.licenseName = '';
    component.checkedInternal = false;
    component.onReferenceChange(null);

    expect(stored()).toEqual(bare());
  });

  it('adds a server to a document that has none', () => {
    open(bare());

    component.addServer();

    expect(stored().servers).toEqual([
      { url: '', description: '', variables: {} },
    ]);
  });
});
