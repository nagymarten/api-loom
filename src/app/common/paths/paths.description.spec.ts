import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { OperationObject } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { PathsComponent } from './paths.component';

describe('PathsComponent texts in their fields', () => {
  let page: HTMLElement;
  let toast: jasmine.Spy;
  let destroy: () => void;

  const render = async (operation: OperationObject) => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [PathsComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ path: '/a', method: 'get' })),
          },
        },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.3',
      paths: { '/a': { get: operation } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    toast = spyOn(MessageService.prototype, 'add');
    const fixture = TestBed.createComponent(PathsComponent);
    fixture.detectChanges();
    // ngModel writes its first value in a microtask.
    await new Promise((resolve) => setTimeout(resolve));
    page = fixture.nativeElement;
    destroy = () => fixture.destroy();
  };

  afterEach(() => {
    destroy();
    localStorage.clear();
  });

  const stored = () =>
    TestBed.inject(ApiDataService).getSwaggerSpecByKey('Shop')!.paths['/a'][
      'get'
    ];
  const description = () =>
    page.querySelector<HTMLTextAreaElement>('#description_label')!;
  const send = (field: Element, ...types: string[]) =>
    types.forEach((type) => field.dispatchEvent(new Event(type)));

  for (const text of ['Lists pets.\n\n- paged\n', 'Lists\r\npets']) {
    it(`leaves ${JSON.stringify(text)} alone on a click`, async () => {
      const operation = { summary: text, operationId: text, description: text };
      await render(operation);

      const fields = page.querySelectorAll(
        '#summary_label, #description_label',
      );
      fields.forEach((field) => send(field, 'focus', 'blur'));

      expect(fields.length).toBe(3);
      expect(description().value).toContain('Lists');
      expect(stored()).toEqual(operation);
      expect(toast).not.toHaveBeenCalled();
    });
  }

  it('keeps the line breaks of a changed description', async () => {
    await render({ description: 'Lists pets.\n\n- paged' });

    description().value += '!';
    send(description(), 'input', 'blur');

    expect(stored().description).toBe('Lists pets.\n\n- paged!');
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('leaves Enter in the description to the browser, which adds a line', async () => {
    await render({ description: 'a' });
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      cancelable: true,
    });

    description().value = 'ab';
    send(description(), 'input');
    description().dispatchEvent(enter);

    expect(enter.defaultPrevented).toBeFalse();
    expect(stored().description).toBe('a');
  });
});
