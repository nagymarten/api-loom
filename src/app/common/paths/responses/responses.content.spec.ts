import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ApiDataService } from '../../../services/api-data.service';
import { ResponsesComponent } from './responses.component';

describe('ResponsesComponent content types', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('are still there after a later edit of the response', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ChangeDetectorRef,
          useValue: { detectChanges: () => undefined },
        },
        { provide: TranslateService, useValue: {} },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {
        '/a': {
          get: { responses: { '200': { content: {} }, '404': {} } },
        },
      },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    const component = TestBed.runInInjectionContext(
      () => new ResponsesComponent(),
    );
    component.apiPath = '/a';
    component.method = 'get';
    component.responses =
      apiData.getSelectedSwaggerSpecValue()!.paths['/a']['get'].responses!;
    let emitted = component.responses;
    component.responsesChange.subscribe((value) => (emitted = value));

    component.onSelect('text/html');
    component.onResponseClick('404');
    component.onResponseClick('200');
    component.onSelect('text/plain');
    component.emitResponsesUpdate();

    expect(Object.keys(emitted['200'].content!)).toEqual([
      'text/html',
      'text/plain',
    ]);
  });
});
