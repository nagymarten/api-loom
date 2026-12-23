import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ResponseObject } from '../../../models/swagger.types';
import { ResponsesComponent } from './responses.component';

describe('ResponsesComponent edits', () => {
  let component: ResponsesComponent;
  let emitted: Record<string, ResponseObject>;

  const open = (
    specVersion: '2.0' | '3.1.0',
    responses: Record<string, ResponseObject>,
  ) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ChangeDetectorRef, useValue: {} },
        { provide: TranslateService, useValue: {} },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    component = TestBed.runInInjectionContext(() => new ResponsesComponent());
    component.specVersion = specVersion;
    component.responses = responses;
    component.responsesChange.subscribe((value) => (emitted = value));
  };

  const next = {
    'X-Next': { description: 'next', schema: { type: 'string' } },
  };

  it('keeps headers as a map', () => {
    open('3.1.0', { '200': { description: 'ok', headers: next } });

    component.selectedResponseData!.description = 'fine';
    component.emitResponsesUpdate();

    expect(emitted['200']).toEqual({ description: 'fine', headers: next });
  });

  it('writes a renamed header under its new name and skips an unnamed one', () => {
    open('3.1.0', { '200': { description: 'ok', headers: next } });

    component.headerParams[0].name = 'X-Page';
    component.addHeader();

    expect(Object.keys(emitted['200'].headers!)).toEqual(['X-Page']);
  });

  it('keeps the schema of a Swagger 2.0 response', () => {
    const response = { description: 'ok', schema: { type: 'string' } };
    open('2.0', { '200': { ...response } });

    component.emitResponsesUpdate();

    expect(emitted['200']).toEqual(response);
  });

  it('does not copy the headers of a deleted response into the next one', () => {
    const ref = { $ref: '#/components/responses/Error' };
    open('3.1.0', {
      '200': { description: 'ok', headers: next },
      default: { ...ref },
    });

    component.removeStatus('200');
    // The click on the chip's remove icon also reaches the chip.
    component.onResponseClick('200');

    expect(emitted).toEqual({ default: ref });
    expect(component.selectedStatus).toBe('default');
  });

  it('shows the response of the endpoint that is open now', () => {
    open('3.1.0', { '200': { description: 'a' }, '404': { description: 'b' } });
    component.onResponseClick('404');
    const next200 = { description: 'c' };

    component.responses = { '200': next200 };

    expect(component.selectedStatus).toBe('200');
    expect(component.selectedResponseData).toBe(next200);

    component.responses = {};

    expect(component.selectedResponseData).toBeNull();
  });
});
