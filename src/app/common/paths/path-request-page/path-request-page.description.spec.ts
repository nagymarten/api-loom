import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { FormControl, FormGroup } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SchemaObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { PathRequestPageComponent } from './path-request-page.component';

describe('PathRequestPageComponent body description', () => {
  let component: PathRequestPageComponent;
  let apiData: ApiDataService;

  const json = (schema: SchemaObject) => ({ 'application/json': { schema } });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TranslateService,
          useValue: { instant: (key: string) => key },
        },
        { provide: MessageService, useValue: { add: () => undefined } },
        {
          provide: ConfirmationService,
          useValue: { confirm: (c: { accept: () => void }) => c.accept() },
        },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    const requestBody = {
      description: 'Body',
      required: true,
      content: json({ type: 'object', description: 'Schema' }),
    };
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: { '/pets': { post: { requestBody } } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(
      () => new PathRequestPageComponent(),
    );
    component.apiPath = '/pets';
    component.method = 'post';
    component.methodDetails = new FormGroup({
      requestBody: new FormControl(JSON.stringify(requestBody)),
    });
    component.initializeRequestBody();
  });

  afterEach(() => localStorage.clear());

  const stored = () =>
    apiData.getSwaggerSpecByKey('Shop')!.paths['/pets']['post'].requestBody!;
  const describeBody = (text: string) => {
    component.description = text;
    component.onDescriptionChange();
  };

  it('changes the body and leaves the schema alone', () => {
    describeBody('New');

    expect(stored()).toEqual({
      description: 'New',
      required: true,
      content: json({ type: 'object', description: 'Schema' }),
    });
  });

  it('is kept when a content type is added', () => {
    component.onSelect('text/plain');

    expect(stored().description).toBe('Body');
  });

  it('is removed when it is cleared', () => {
    describeBody('');

    expect('description' in stored()).toBeFalse();
  });
});
