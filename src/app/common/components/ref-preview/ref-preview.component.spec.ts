import { TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationService } from 'primeng/api';
import { ResponseObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { PathRequestPageComponent } from '../../paths/path-request-page/path-request-page.component';
import { ResponsesComponent } from '../../paths/responses/responses.component';

describe('referenced request bodies and responses', () => {
  const components = {
    requestBodies: { 'Pet/new': { description: 'A new pet' } },
    responses: { NotFound: { description: 'No such pet' } },
  };
  const requestRef = { $ref: '#/components/requestBodies/Pet~1new' };
  const responseRef = { $ref: '#/components/responses/NotFound' };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [provideNoopAnimations(), ConfirmationService],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {
        '/pets': {
          post: { requestBody: requestRef },
          put: { requestBody: { description: 'Inline' } },
        },
      },
      components,
    });
    apiData.setSelectedSwaggerSpec('Shop');
  });

  afterEach(() => localStorage.clear());

  const openRequest = () => {
    const fixture = TestBed.createComponent(PathRequestPageComponent);
    const open = (method: string) => {
      fixture.componentRef.setInput('methodDetails', new FormGroup({}));
      fixture.componentRef.setInput('apiPath', '/pets');
      fixture.componentRef.setInput('method', method);
      fixture.detectChanges();
    };
    return { element: fixture.nativeElement as HTMLElement, open };
  };
  const editable = (element: HTMLElement) =>
    !element.querySelector('textarea')!.closest('[hidden]');
  const preview = (element: HTMLElement) =>
    element.querySelector('app-ref-preview pre')?.textContent;

  it('shows what a request body refers to instead of the editors', () => {
    const { element, open } = openRequest();

    open('post');

    expect(preview(element)).toContain('A new pet');
    expect(editable(element)).toBeFalse();
  });

  it('brings the editors back for an inline request body', () => {
    const { element, open } = openRequest();

    open('post');
    open('put');

    expect(preview(element)).toBeUndefined();
    expect(editable(element)).toBeTrue();
  });

  it('shows what a response refers to instead of the editors', () => {
    const fixture = TestBed.createComponent(ResponsesComponent);
    const responses: Record<string, ResponseObject> = { '404': responseRef };

    fixture.componentRef.setInput('specVersion', '3.0.0');
    fixture.componentRef.setInput('responses', responses);
    fixture.detectChanges();

    expect(preview(fixture.nativeElement)).toContain('No such pet');
    expect(editable(fixture.nativeElement)).toBeFalse();
  });
});
