import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { SchemaObject } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { SchemasComponent } from './schemas.component';

describe('SchemasComponent', () => {
  let destroy: () => void;

  const render = (
    params: Record<string, string>,
    model: SchemaObject = {},
    params$: Observable<Record<string, string>> = of(params),
  ) => {
    TestBed.configureTestingModule({
      imports: [SchemasComponent, TranslateModule.forRoot()],
      providers: [
        { provide: ActivatedRoute, useValue: { params: params$ } },
        { provide: Router, useValue: {} },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {},
      components: { schemas: { User: { type: 'object', ...model }, Pet: {} } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    const fixture = TestBed.createComponent(SchemasComponent);
    fixture.detectChanges();
    destroy = () => fixture.destroy();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('shows nothing to edit while no model is selected', () => {
    const page = render({});

    expect(page.querySelector('app-schema-tabs')).toBeNull();
  });

  it('shows the selected model', () => {
    const page = render({ schema: 'User' });

    expect(page.querySelector('app-schema-tabs')).not.toBeNull();
  });

  const storedModel = () => {
    const spec = TestBed.inject(ApiDataService).getSwaggerSpecByKey('Shop')!;
    return spec.components!.schemas!['User'];
  };
  const describeModel = (page: HTMLElement, text: string) => {
    const field = page.querySelector('textarea')!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    return storedModel();
  };

  it('adds no description when the empty field is left', () => {
    const page = render({ schema: 'User' });

    expect('description' in describeModel(page, '')).toBeFalse();
  });

  it('stores a description, and removes one that is cleared', () => {
    const page = render({ schema: 'User' });

    expect(describeModel(page, 'A user').description).toBe('A user');
    expect('description' in describeModel(page, '')).toBeFalse();
  });

  for (const description of ['A user\n\n- one\n', 'A user\r\n- one']) {
    it(`leaves ${JSON.stringify(description)} alone on a click`, async () => {
      const page = render({ schema: 'User' }, { description });
      const toast = spyOn(MessageService.prototype, 'add');
      await new Promise((resolve) => setTimeout(resolve));

      const field = page.querySelector('textarea')!;
      field.dispatchEvent(new Event('focus'));
      field.dispatchEvent(new Event('blur'));

      expect(field.value).toContain('A user');
      expect(storedModel().description).toBe(description);
      expect(toast).not.toHaveBeenCalled();
    });
  }

  it('keeps the line breaks of a changed description', async () => {
    const page = render({ schema: 'User' }, { description: 'a\n\n- b' });
    await new Promise((resolve) => setTimeout(resolve));

    const { value } = page.querySelector('textarea')!;

    expect(describeModel(page, value + 'c').description).toBe('a\n\n- bc');
  });

  it('saves a half-typed description to its own model, not to the next', () => {
    const params = { schema: 'User' };
    const route = new BehaviorSubject<Record<string, string>>(params);
    const page = render(params, {}, route);
    const field = page.querySelector('textarea')!;
    field.value = 'half';
    field.dispatchEvent(new Event('input'));

    route.next({ schema: 'Pet' });
    field.dispatchEvent(new Event('blur'));

    const spec = TestBed.inject(ApiDataService).getSwaggerSpecByKey('Shop')!;
    expect('description' in spec.components!.schemas!['Pet']).toBeFalse();
    expect(storedModel().description).toBe('half');
  });

  for (const [way, leave] of [
    ['page', () => destroy()],
    ['tab', () => window.dispatchEvent(new Event('pagehide'))],
  ] as const) {
    it(`saves a half-typed description when the ${way} goes away`, () => {
      const field = render({ schema: 'User' }).querySelector('textarea')!;
      field.value = 'half';
      field.dispatchEvent(new Event('input'));

      leave();

      expect(storedModel().description).toBe('half');
    });
  }

  it('leaves Enter in the description to the browser, which adds a line', () => {
    const page = render({ schema: 'User' });
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      cancelable: true,
    });
    const field = page.querySelector('textarea')!;
    field.value = 'half';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(enter);

    expect(enter.defaultPrevented).toBeFalse();
    expect('description' in storedModel()).toBeFalse();
  });
});
