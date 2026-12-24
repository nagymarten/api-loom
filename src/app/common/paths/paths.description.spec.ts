import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  ParamMap,
  provideRouter,
} from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { BehaviorSubject } from 'rxjs';
import { OperationObject } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { PathsComponent } from './paths.component';

describe('PathsComponent texts in their fields', () => {
  let page: HTMLElement;
  let toast: jasmine.Spy;
  let destroy: () => void;
  let settle: () => Promise<void>;
  let route: BehaviorSubject<ParamMap>;

  const at = (path: string) => convertToParamMap({ path, method: 'get' });

  const render = async (operation: OperationObject) => {
    localStorage.clear();
    route = new BehaviorSubject(at('/a'));
    TestBed.configureTestingModule({
      imports: [PathsComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: route },
        },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.3',
      paths: { '/a': { get: operation }, '/b': { get: { summary: 'b' } } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    toast = spyOn(MessageService.prototype, 'add');
    const fixture = TestBed.createComponent(PathsComponent);
    settle = async () => {
      fixture.detectChanges();
      // ngModel writes its value in a microtask.
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    await settle();
    page = fixture.nativeElement;
    destroy = () => fixture.destroy();
  };

  afterEach(() => {
    destroy();
    localStorage.clear();
  });

  const stored = (path = '/a') =>
    TestBed.inject(ApiDataService).getSwaggerSpecByKey('Shop')!.paths[path][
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

  const ways = {
    'another operation opens': () => {
      route.next(at('/b'));
      return settle();
    },
    'the page goes away': async () => destroy(),
    'the tab goes away': async () => {
      window.dispatchEvent(new Event('pagehide'));
    },
  };

  for (const [event, leave] of Object.entries(ways)) {
    it(`saves half-typed texts to their operation when ${event}`, async () => {
      const limit = { name: 'limit', in: 'query' as const, description: 'a' };
      await render({ description: 'a', parameters: [limit] });
      const ofParameter = page.querySelector<HTMLTextAreaElement>(
        'app-parameters textarea',
      )!;

      ofParameter.value = 'Page size';
      send(ofParameter, 'input');
      description().value = 'half';
      send(description(), 'input');
      await leave();

      expect(stored()).toEqual({
        description: 'half',
        parameters: [{ ...limit, description: 'Page size' }],
      });
      expect(stored('/b')).toEqual({ summary: 'b' });
    });
  }

  it('shows the texts of the operation that opens', async () => {
    await render({ description: 'a' });
    description().value = 'half';
    send(description(), 'input');

    await ways['another operation opens']();

    expect(description().value).toBe('');
  });

  it('keeps a half-typed text when something else is saved', async () => {
    await render({ summary: 'old', description: 'a' });
    description().value = 'half';
    send(description(), 'input');

    const apiData = TestBed.inject(ApiDataService);
    const spec = apiData.getSelectedSwaggerSpecValue()!;
    spec.paths['/a']['get'].summary = 'new';
    apiData.updateSwaggerSpec(spec);
    await settle();

    expect(description().value).toBe('half');
    expect(page.querySelector<HTMLInputElement>('#summary_label')!.value).toBe(
      'new',
    );
  });
});
