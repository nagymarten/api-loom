import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { BehaviorSubject } from 'rxjs';
import { SchemaObject } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { SchemaTabsComponent } from '../components/schema-tabs/schema-tabs.component';
import { renameSchema } from '../utils/rename-schema';
import { SchemasComponent } from './schemas.component';

describe('SchemasComponent and the address', () => {
  const pet = { $ref: '#/components/schemas/Pet' };
  let apiData: ApiDataService;
  let route: BehaviorSubject<Record<string, string>>;
  let navigate: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    route = new BehaviorSubject<Record<string, string>>({ schema: 'Dog' });
    navigate = jasmine.createSpy('navigate');
    TestBed.configureTestingModule({
      imports: [
        SchemasComponent,
        SchemaTabsComponent,
        TranslateModule.forRoot(),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { params: route } },
        { provide: Router, useValue: { navigate } },
        MessageService,
        ConfirmationService,
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {},
      components: {
        schemas: {
          Pet: { type: 'object', properties: { id: { type: 'string' } } },
          Dog: { allOf: [pet] },
        },
      },
    });
    apiData.setSelectedSwaggerSpec('Shop');
  });

  afterEach(() => localStorage.clear());

  const render = () => {
    const fixture = TestBed.createComponent(SchemasComponent);
    const page: HTMLElement = fixture.nativeElement;
    // ngModel writes its value in a microtask.
    const settle = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    const goTo = (schema: string) => {
      route.next({ schema });
      return settle();
    };
    return { page, settle, goTo, nameField: () => page.querySelector('input') };
  };
  const models = () =>
    Object.keys(apiData.getSwaggerSpecByKey('Shop')!.components!.schemas!);
  const leave = (field: HTMLInputElement, name: string) => {
    field.value = name;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
  };

  it('shows nothing to edit for a name that is not in the document', async () => {
    const { page, settle, goTo, nameField } = render();
    await settle();
    expect(nameField()!.value).toBe('Dog');

    await goTo('object');

    expect(nameField()).toBeNull();
    expect(page.querySelector('app-schema-tabs')).toBeNull();
    expect(models()).toEqual(['Pet', 'Dog']);
  });

  it('shows the model again once the address names one', async () => {
    const { settle, goTo, nameField } = render();
    await settle();

    await goTo('object');
    await goTo('Pet');

    expect(nameField()!.value).toBe('Pet');
  });

  it('ends on the model renamed in its name field, and Back renames nothing', async () => {
    const { settle, goTo, nameField } = render();
    await settle();

    leave(nameField()!, 'Hound');
    expect(navigate).toHaveBeenCalledOnceWith(['/schemas', 'Hound']);
    await goTo('Hound');
    expect(nameField()!.value).toBe('Hound');

    await goTo('Dog');

    expect(nameField()).toBeNull();
    expect(models()).toEqual(['Pet', 'Hound']);
  });

  it('ends on the model renamed in the sidebar', async () => {
    const { settle, goTo, nameField } = render();
    await settle();

    const spec = apiData.getSelectedSwaggerSpecValue()!;
    renameSchema(spec, 'Dog', 'Hound');
    apiData.updateSwaggerSpec(spec);
    await goTo('Hound');

    expect(nameField()!.value).toBe('Hound');
  });

  it('keeps the model while its name field holds another text', async () => {
    const { page, settle, nameField } = render();
    await settle();
    const field = nameField()!;
    field.value = 'Dog ';
    field.dispatchEvent(new Event('input'));

    const spec = apiData.getSelectedSwaggerSpecValue()!;
    apiData.updateSwaggerSpec({ ...spec, info: { title: 'New' } });
    await settle();

    expect(page.querySelector('app-schema-tabs')).not.toBeNull();
  });

  const linksOf = async (schema: SchemaObject) => {
    const fixture = TestBed.createComponent(SchemaTabsComponent);
    fixture.componentRef.setInput('apiDataService', apiData);
    fixture.componentRef.setInput('selectedSchema', schema);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('app-ref-button button'),
    );
  };

  for (const [place, schema] of Object.entries({
    allOf: { allOf: [pet] },
    oneOf: { oneOf: [pet] },
    anyOf: { anyOf: [pet] },
    properties: { type: 'object', properties: { owner: pet } },
  })) {
    it(`opens the model from its link in ${place}`, async () => {
      const links = await linksOf(schema);
      expect(links.length).toBe(1);

      links[0].click();

      expect(navigate).toHaveBeenCalledOnceWith(['/schemas', 'Pet']);
    });
  }

  it('opens a model with a slash in its name from its link in a 2.0 document', async () => {
    apiData.storeSwaggerSpec('Old', {
      swagger: '2.0',
      paths: {},
      definitions: { 'a/b': { type: 'object' } },
    });
    apiData.setSelectedSwaggerSpec('Old');

    const links = await linksOf({ allOf: [{ $ref: '#/definitions/a~1b' }] });
    links[0].click();

    expect(navigate).toHaveBeenCalledOnceWith(['/schemas', 'a/b']);
  });

  it('offers no link to what is not a model of the document', async () => {
    const elsewhere = { $ref: 'other.yaml#/components/schemas/Pet' };
    const missing = { $ref: '#/components/schemas/Cat' };

    expect((await linksOf({ allOf: [elsewhere, missing] })).length).toBe(0);
  });
});
