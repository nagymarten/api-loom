import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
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

  it('saves a header that was just typed when another status opens', () => {
    open('3.1.0', {
      '200': { description: 'ok', headers: next },
      '404': { description: 'none' },
    });

    component.headerParams[0].description = 'typed';
    component.debouncedEmitUpdate();
    component.onResponseClick('404');

    expect(emitted['200'].headers!['X-Next'].description).toBe('typed');
    expect(emitted['404']).toEqual({ description: 'none' });
    expect(component.headerParams).toEqual([]);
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

describe('ResponsesComponent header description', () => {
  it('keeps its line breaks when it is edited', async () => {
    TestBed.configureTestingModule({
      imports: [ResponsesComponent, TranslateModule.forRoot()],
      providers: [provideNoopAnimations(), MessageService, ConfirmationService],
    });
    const fixture = TestBed.createComponent(ResponsesComponent);
    const component = fixture.componentInstance;
    component.specVersion = '3.0.0';
    component.responses = {
      '200': {
        description: 'ok',
        headers: { 'X-Next': { description: 'one\n- two', schema: {} } },
      },
    };
    let emitted: Record<string, ResponseObject> = {};
    component.responsesChange.subscribe((value) => (emitted = value));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));

    const field: HTMLTextAreaElement = fixture.nativeElement.querySelector(
      'textarea#header-description-0',
    );
    field.value += '!';
    field.dispatchEvent(new Event('input'));
    component.emitResponsesUpdate();

    expect(emitted['200'].headers!['X-Next'].description).toBe('one\n- two!');
  });
});
