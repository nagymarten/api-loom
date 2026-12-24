import { TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SchemaObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { SchemeTypeOverlayPanelComponent } from './scheme-type-overlay-panel.component';

describe('SchemeTypeOverlayPanelComponent changing the type', () => {
  const open = (schema: SchemaObject) => {
    localStorage.clear();
    const translate = { setDefaultLang: () => undefined, use: () => undefined };
    const component = TestBed.runInInjectionContext(
      () =>
        new SchemeTypeOverlayPanelComponent(
          TestBed.inject(ApiDataService),
          translate as unknown as TranslateService,
        ),
    );
    component.selectedCol = schema;
    component.rowData = {} as typeof component.rowData;
    return component;
  };
  const stored = (schema: SchemaObject) => JSON.parse(JSON.stringify(schema));
  const select = (schema: SchemaObject, name: string) => {
    const component = open(schema);
    component.selectedType = { name };
    component.onTypeSelect();
    return stored(schema);
  };

  it('drops the limits of the old type, also 0 and false', () => {
    const text = {
      type: 'string',
      description: 'd',
      pattern: '^a',
      minLength: 0,
      maxLength: 3,
    };
    expect(select(text, 'integer')).toEqual({
      type: 'integer',
      description: 'd',
    });
    expect(
      select({ type: 'integer', minimum: 0, default: 0 }, 'string'),
    ).toEqual({ type: 'string' });
    const object = {
      type: 'object',
      properties: { a: {} },
      required: ['a'],
      additionalProperties: false,
    } as unknown as SchemaObject;
    expect(select(object, 'string')).toEqual({ type: 'string' });
  });

  it('keeps the string limits while string is one of the types', () => {
    const schema: SchemaObject = { type: 'string', pattern: '^a' };
    open(schema).onSelectedMultipleTypesChange([
      { name: 'string' },
      { name: 'integer' },
    ]);
    expect(stored(schema)).toEqual({
      type: ['string', 'integer'],
      pattern: '^a',
    });
  });

  const tick = (schema: SchemaObject, ...names: string[]) => {
    const component = open(schema);
    component.isMultiselect = true;
    component.onMultislectChange();
    component.onSelectedMultipleTypesChange(names.map((name) => ({ name })));
    return component;
  };

  it('removes nothing when a second type is added', () => {
    for (const schema of [
      { type: 'object', properties: { a: {} }, required: ['a'] },
      { type: 'array', items: { type: 'string' }, minItems: 0 },
      { type: 'integer', minimum: 0, maximum: 5, default: 1 },
    ] as SchemaObject[]) {
      const before = stored(schema);
      const type = schema.type as string;

      tick(schema, type, 'string');

      expect(stored(schema)).toEqual({ ...before, type: [type, 'string'] });
    }
  });

  it('keeps null when a second type is added', () => {
    const schema: SchemaObject = { type: ['string', 'null'], minLength: 1 };

    const component = tick(schema, 'string', 'integer');

    expect(stored(schema)).toEqual({
      type: ['string', 'integer', 'null'],
      minLength: 1,
    });
    expect(component.isNullableMultiselect).toBeTrue();
  });

  it('removes what belongs to an unticked type, and shows the rest', () => {
    const schema: SchemaObject = {
      type: ['object', 'string'],
      properties: { a: {} },
      required: ['a'],
      minLength: 1,
    };

    const component = tick(schema, 'string');

    expect(stored(schema)).toEqual({ type: 'string', minLength: 1 });
    expect(component.stringMinLength).toBe(1);
  });

  it('starts the multi-select with the types of the schema', () => {
    const dictionary: SchemaObject = {
      type: 'object',
      additionalProperties: { type: 'string' },
    };
    const component = open(dictionary);
    component.selectedType = { name: 'dictionary' };

    component.onMultislectChange();

    expect(component.selectedMultipleTypes).toEqual([{ name: 'object' }]);
  });

  it('leaves only what applies next to a reference', () => {
    const schema: SchemaObject = {
      type: 'string',
      pattern: '^a',
      enum: ['a'],
      description: 'd',
      readOnly: true,
    };
    open(schema).onSchemeSelect({ name: 'Dog', details: {} });
    expect(stored(schema)).toEqual({
      $ref: '#/components/schemas/Dog',
      description: 'd',
      readOnly: true,
    });
  });

  const chooseEnum = (schema: SchemaObject) => {
    const component = open(schema);
    component.selectedType = { name: 'enum' };
    component.onTypeSelect();
    return component;
  };
  const type = (component: SchemeTypeOverlayPanelComponent, value: string) => {
    component.addEnumValue();
    component.enumValues[component.enumValues.length - 1] = value;
    component.onEnumValuesChange();
  };

  it('leaves the schema alone until enum has a value', () => {
    const schema: SchemaObject = { type: 'string', pattern: '^a' };
    chooseEnum(schema).addEnumValue();

    expect(stored(schema)).toEqual({ type: 'string', pattern: '^a' });
  });

  it('replaces the old type and its keywords with the typed values', () => {
    const schema: SchemaObject = {
      type: 'string',
      pattern: '^a',
      default: 'ab',
      description: 'd',
      readOnly: true,
    };
    const component = chooseEnum(schema);
    type(component, 'x');
    type(component, 'y');

    expect(stored(schema)).toEqual({
      enum: ['x', 'y'],
      description: 'd',
      readOnly: true,
    });
  });

  it('removes enum with its last value, and keeps a type that enum never replaced', () => {
    const enumOnly: SchemaObject = { enum: ['a'] };
    const component = open(enumOnly);
    component.enumValues = ['a'];
    component.removeEnumValue(0);
    expect(stored(enumOnly)).toEqual({});

    const text: SchemaObject = { type: 'string' };
    const chosen = chooseEnum(text);
    chosen.addEnumValue();
    chosen.removeEnumValue(0);
    expect(stored(text)).toEqual({ type: 'string' });
  });

  it('keeps the type of an enum whose value is emptied and typed again', () => {
    const schema = { type: 'integer', enum: [1] } as unknown as SchemaObject;
    const component = open(schema);
    component.enumValues = [''];
    component.onEnumValuesChange();
    component.enumValues = ['2'];
    component.onEnumValuesChange();

    expect(stored(schema)).toEqual({ type: 'integer', enum: [2] });
  });

  it('saves what is typed in the value field, without the values of the row opened before', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [SchemeTypeOverlayPanelComponent, TranslateModule.forRoot()],
    });
    const fixture = TestBed.createComponent(SchemeTypeOverlayPanelComponent);
    const component = fixture.componentInstance;
    const second: SchemaObject = { type: 'string' };
    component.apiSchemas = [];
    component.rowData = { type: 'string' } as typeof component.rowData;
    const button = document.body.appendChild(document.createElement('button'));
    fixture.detectChanges();
    const openRow = async (schema: SchemaObject) => {
      component.selectedCol = schema;
      button.onclick = (event) =>
        component.toggleOverlay(event, component.rowData, schema);
      button.click();
      fixture.detectChanges();
      await fixture.whenStable();
    };

    await openRow({ enum: ['other'] });
    component.op.hide();
    await openRow(second);
    component.selectedType = { name: 'enum' };
    component.onTypeSelect();
    component.addEnumValue();
    fixture.detectChanges();
    await fixture.whenStable();
    const inputs = document.querySelectorAll<HTMLInputElement>(
      'input[placeholder="SCHEME_OVERLAY.ENTER_ENUM_VALUE"]',
    );
    expect(inputs.length).toBe(1);
    inputs[0].value = 'x';
    inputs[0].dispatchEvent(new Event('input'));

    expect(stored(second)).toEqual({ enum: ['x'] });
    fixture.destroy();
    button.remove();
  });

  it('stores the values of an integer enum as numbers', () => {
    const schema = {
      type: 'integer',
      enum: [1, 2, 3],
    } as unknown as SchemaObject;
    const component = open(schema);
    component.enumValues = [
      '7',
      2 as unknown as string,
      3 as unknown as string,
    ];
    component.onEnumValuesChange();
    component.onMarkAsDefault(0);

    expect(stored(schema)).toEqual({
      type: 'integer',
      enum: [7, 2, 3],
      default: 7,
    });
  });
});

describe('SchemeTypeOverlayPanelComponent opening another row', () => {
  let component: SchemeTypeOverlayPanelComponent;
  let button: HTMLButtonElement;
  let render: () => void;
  let destroy: () => void;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [SchemeTypeOverlayPanelComponent, TranslateModule.forRoot()],
    });
    const fixture = TestBed.createComponent(SchemeTypeOverlayPanelComponent);
    component = fixture.componentInstance;
    component.apiSchemas = [];
    button = document.body.appendChild(document.createElement('button'));
    fixture.detectChanges();
    render = () => fixture.detectChanges();
    destroy = () => fixture.destroy();
  });

  afterEach(() => {
    destroy();
    button.remove();
  });

  const openRow = async (schema: SchemaObject, type = 'string') => {
    component.op.hide();
    component.selectedCol = schema;
    component.rowData = { type } as typeof component.rowData;
    button.onclick = (event) =>
      component.toggleOverlay(event, component.rowData, schema);
    button.click();
    await new Promise((resolve) => setTimeout(resolve));
  };
  const both = (extra: SchemaObject = {}): SchemaObject => ({
    type: ['string', 'integer'],
    pattern: '^a',
    minimum: 1,
    ...extra,
  });

  it('leaves the multiple types and limits of the former row behind', async () => {
    await openRow(both());
    expect(component.isMultiselect).toBeTrue();

    await openRow({ type: 'string', pattern: '^b' });

    expect(component.isMultiselect).toBeFalse();
    expect(component.selectedMultipleTypes).toEqual([]);
    expect(component.temporaryMultiSelectMenu).toEqual([]);
    expect(component.multipleFormats).toEqual([]);
    expect(component.stringMultiselectPattern).toBe('^b');
    expect(component.minimumMultiselect).toBeNull();
  });

  it('shows the own types of a row with several types', async () => {
    await openRow({ type: 'boolean' }, 'boolean');
    await openRow(both({ type: ['string', 'integer', 'null'] }));

    expect(component.isMultiselect).toBeTrue();
    expect(component.selectedType).toBeUndefined();
    expect(component.isNullableMultiselect).toBeTrue();

    const formats = component.multipleFormats.length;
    component.isMultiselectAndMoreThanOne = false;
    await openRow(both());

    expect(component.isMultiselectAndMoreThanOne).toBeTrue();
    expect(component.isNullableMultiselect).toBeFalse();
    expect(component.multipleFormats.length).toBe(formats);
  });

  it('shows a nullable object with properties as nullable', async () => {
    const row = 'object or null';
    await openRow({ type: ['object', 'null'], properties: { a: {} } }, row);
    expect(component.isNullableObject).toBeTrue();

    await openRow({ type: 'object', properties: { a: {} } }, 'object {1}');
    expect(component.isNullableObject).toBeFalse();
  });

  it('opens a nullable enum, dictionary and combined schema as what it is', async () => {
    const kinds = {
      enum: { type: ['string', 'null'], enum: ['a'] },
      dictionary: { type: ['object', 'null'], additionalProperties: {} },
      oneOf: { type: ['object', 'null'], oneOf: [{}] },
      array: { type: ['array', 'null'], items: {} },
      object: {
        type: ['object', 'null'],
        properties: {},
        additionalProperties: {},
      },
    };
    for (const [name, schema] of Object.entries(kinds)) {
      await openRow(schema, 'object or null {1}');
      expect(component.selectedType).toEqual({ name });
    }
  });

  const additionalSwitch = async (schema: SchemaObject) => {
    await openRow(schema, 'object {1}');
    render();
    await new Promise((resolve) => setTimeout(resolve));
    render();
    return document.querySelector<HTMLInputElement>(
      '.p-popover #allow_additional_properties input',
    )!;
  };

  ['object', ['object', 'null'], ['object', 'string']].forEach((type) => {
    it(`keeps the additional schema of ${type} when its switch is clicked`, async () => {
      const schema = {
        type,
        properties: { x: { type: 'string' } },
        additionalProperties: { type: 'integer', minimum: 3 },
      };
      const before = structuredClone(schema);
      const input = await additionalSwitch(schema);

      input.click();
      expect(schema).toEqual(before);
      input.click();
      expect(schema).toEqual(before);
    });
  });

  it('switches additional properties on and off without a schema', async () => {
    const open = { type: 'object', properties: {} };
    const schema: unknown = { ...open, additionalProperties: false };
    const input = await additionalSwitch(schema as SchemaObject);

    input.click();
    expect(schema).toEqual(open);
    input.click();
    expect(schema).toEqual({ ...open, additionalProperties: false });
  });

  it('takes the last of the models chosen in a row', async () => {
    const schema: SchemaObject = { type: 'string' };
    await openRow(schema);

    for (const name of ['Cat', 'Dog', 'Cat']) {
      component.onSchemeSelect({ name, details: {} });

      expect(schema).toEqual({ $ref: `#/components/schemas/${name}` });
    }
  });

  it('replaces the whole reference, also one to another file', async () => {
    const elsewhere = 'other.yaml#/components/schemas/Foo';
    const apiData = TestBed.inject(ApiDataService);
    const version = spyOn(apiData, 'getSelectedSwaggerSpecValue');
    for (const [spec, prefix] of [
      [{ openapi: '3.0.3' }, '#/components/schemas/'],
      [{ swagger: '2.0' }, '#/definitions/'],
    ] as const) {
      version.and.returnValue({ ...spec, paths: {} });
      for (const start of [{ $ref: elsewhere }, { $ref: 'pet.yaml' }]) {
        const schema: SchemaObject = { ...start, description: 'd' };
        await openRow(schema, 'Foo');

        component.onSchemeSelect({ name: 'Cat', details: {} });
        component.onSchemeSelect({ name: 'Dog', details: {} });

        expect(schema).toEqual({ $ref: `${prefix}Dog`, description: 'd' });
      }
    }
  });

  const documents = [
    [{ swagger: '2.0' }, 'x-nullable'],
    [{ openapi: '3.0.3' }, 'nullable'],
  ] as const;
  const switches = [
    ['string', 'isNullableString'],
    ['integer', 'isNullableInteger'],
    ['number', 'isNullableNumber'],
    ['boolean', 'isNullableBoolean'],
    ['array', 'isNullableArray'],
    ['object', 'isNullableObject'],
  ] as const;

  documents.forEach(([version, keyword]) => {
    it(`reads and writes ${keyword}, and drops it with the type`, async () => {
      const nullable = (type: string) =>
        ({ type, [keyword]: true }) as unknown as SchemaObject;
      const apiData = TestBed.inject(ApiDataService);
      spyOn(apiData, 'getSelectedSwaggerSpecValue').and.returnValue({
        ...version,
        paths: {},
      });

      for (const [type, field] of switches) {
        const schema = nullable(type);
        await openRow(schema, type);
        expect(component[field]).withContext(type).toBeTrue();

        component.onFieldChange(field, false);
        expect(schema).toEqual({ type });

        component.onFieldChange(field, true);
        expect(schema).toEqual(nullable(type));
      }

      const schema = nullable('string');
      await openRow(schema);
      component.selectedType = { name: 'integer' };
      component.onTypeSelect();
      expect(JSON.parse(JSON.stringify(schema))).toEqual({ type: 'integer' });
    });
  });

  it('offers one type in 3.0, and keeps the other keywords of a type list', async () => {
    const apiData = TestBed.inject(ApiDataService);
    const version = spyOn(apiData, 'getSelectedSwaggerSpecValue');
    const toggle = () => {
      render();
      return document.querySelector('.p-popover #isMultiselect');
    };
    version.and.returnValue({ openapi: '3.1.0', paths: {} });
    await openRow(both());
    expect(toggle()).not.toBeNull();

    version.and.returnValue({ openapi: '3.0.3', paths: {} });
    const schema = both({ type: ['string', 'integer', 'null'] });
    await openRow(schema);
    expect(toggle()).toBeNull();
    expect(component.listedTypes).toBe('string or integer');

    component.selectedType = { name: 'integer' };
    component.onTypeSelect();

    expect(schema).toEqual({
      type: 'integer',
      nullable: true,
      pattern: '^a',
      minimum: 1,
    });
    expect(component.minimumInteger).toBe(1);
    expect(component.isNullableInteger).toBeTrue();
    expect(component.isMultiselect).toBeFalse();
  });

  it('switches null in a document whose version is a number', async () => {
    const spec = JSON.parse('{"openapi": 3.0, "paths": {}}');
    const apiData = TestBed.inject(ApiDataService);
    spyOn(apiData, 'getSelectedSwaggerSpecValue').and.returnValue(spec);
    const schema: SchemaObject = { type: 'string' };
    await openRow(schema);

    component.onFieldChange('isNullableString', true);

    expect(schema).toEqual({ type: 'string', nullable: true });
  });

  it('loads the fields of a type written as a list of one', async () => {
    await openRow({ type: 'integer', minimum: 1 }, 'integer');
    await openRow({ type: ['integer'], minimum: 7 }, 'integer');

    expect(component.minimumInteger).toBe(7);
  });

  it('does not repoint the reference of the former row', async () => {
    const first: SchemaObject = { $ref: '#/components/schemas/Cat' };
    const second: SchemaObject = { type: 'string' };
    await openRow(first, 'Cat');
    await openRow(second);

    component.onSchemeSelect({ name: 'Dog', details: {} });

    expect(first.$ref).toBe('#/components/schemas/Cat');
    expect(second.$ref).toBe('#/components/schemas/Dog');
  });
});

describe('SchemeTypeOverlayPanelComponent combining schemas', () => {
  const keywords = { AND: 'allOf', OR: 'anyOf', XOR: 'oneOf' } as const;
  const cat = { $ref: '#/components/schemas/Cat' };
  const dog = { $ref: '#/components/schemas/Dog' };

  const combine = (schema: SchemaObject, way: string) => {
    const translate = { setDefaultLang: () => undefined, use: () => undefined };
    const component = TestBed.runInInjectionContext(
      () =>
        new SchemeTypeOverlayPanelComponent(
          TestBed.inject(ApiDataService),
          translate as unknown as TranslateService,
        ),
    );
    component.selectedCol = schema;
    component.rowData = {} as typeof component.rowData;
    component.selectedCombineType = { name: way };
    component.onCombineTypeChange();
    return component;
  };

  beforeEach(() => localStorage.clear());

  for (const from of Object.values(keywords)) {
    for (const [way, to] of Object.entries(keywords)) {
      it(`keeps the members and the texts from ${from} to ${to}`, () => {
        const texts = { title: 't', description: 'd', deprecated: true };
        const schema: SchemaObject = { ...texts, [from]: [dog, cat] };

        combine(schema, way);

        expect(schema).toEqual({ ...texts, [to]: [dog, cat] });
      });
    }
  }

  it('makes a reference the first member', () => {
    const schema: SchemaObject = { ...cat, description: 'd' };

    combine(schema, 'AND');

    expect(schema).toEqual({ description: 'd', allOf: [cat] });
  });

  it('makes a plain type the first member, with its keywords', () => {
    const object = {
      type: 'object',
      properties: { city: { type: 'string' } },
      required: ['city'],
      additionalProperties: false,
      nullable: true,
    } as unknown as SchemaObject;
    const text = { type: 'string', minLength: 0, enum: ['a'], default: 'a' };

    for (const type of [object, text]) {
      const outer = { description: 'd', 'x-row': { id: 'r' } };
      const schema: SchemaObject = { ...type, ...outer };
      combine(schema, 'XOR');
      expect(schema).toEqual({
        ...outer,
        oneOf: [type],
      });
    }
  });

  it('starts with an empty list without a type', () => {
    const schema: SchemaObject = { description: 'd' };

    const component = combine(schema, 'OR');

    expect(schema).toEqual({ description: 'd', anyOf: [] });
    expect(component.rowData.showAddButton).toBeTrue();
  });

  it('shows the fields of the combined schema, not of the former type', () => {
    const schema: SchemaObject = { type: 'object', minProperties: 2 };
    const component = combine(schema, 'AND');

    expect(component.selectedType).toEqual({ name: 'allOf' });
    expect(component.minProperties).toBeNull();
  });
});
