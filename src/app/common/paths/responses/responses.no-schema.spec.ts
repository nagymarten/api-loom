import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ApiDataService } from '../../../services/api-data.service';
import { SchemaTabsComponent } from '../../components/schema-tabs/schema-tabs.component';
import { ResponsesComponent } from './responses.component';

describe('A content type without a schema', () => {
  let apiData: ApiDataService;
  let component: ResponsesComponent;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [
        {
          provide: ChangeDetectorRef,
          useValue: { detectChanges: () => undefined },
        },
        { provide: MessageService, useValue: { add: () => undefined } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (c: { accept: () => void }) => c.accept() },
        },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    const content = { 'application/json': { example: 1 } };
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: { '/a': { get: { responses: { '200': { content } } } } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ResponsesComponent());
    component.apiPath = '/a';
    component.method = 'get';
    component.responses =
      apiData.getSelectedSwaggerSpecValue()!.paths['/a']['get'].responses!;
    component.buttonContainer = {
      nativeElement: document.createElement('div'),
    };
    component.ngOnInit();
  });

  afterEach(() => localStorage.clear());

  const stored = () =>
    Object.keys(
      apiData.getSwaggerSpecByKey('Shop')!.paths['/a']['get'].responses!['200']
        .content!,
    );

  it('is deleted from the document', () => {
    component.deleteContentType('application/json');

    expect(stored()).toEqual([]);
  });

  it('offers application/json first once it is deleted', () => {
    component.deleteContentType('application/json');

    expect(component.filteredMenuItems[0].label).toBe('application/json');
  });

  it('shows an empty schema tree', () => {
    const fixture = TestBed.createComponent(SchemaTabsComponent);
    fixture.componentRef.setInput('apiDataService', apiData);
    fixture.componentRef.setInput('selectedSchema', null);
    fixture.detectChanges();

    expect(fixture.componentInstance.jsonTree).toEqual([]);
  });
});
