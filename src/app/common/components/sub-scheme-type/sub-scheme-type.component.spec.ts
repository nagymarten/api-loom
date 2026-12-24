import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { SubSchemeTypeComponent } from './sub-scheme-type.component';

describe('SubSchemeTypeComponent', () => {
  const create = async (container: object) => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [SubSchemeTypeComponent, TranslateModule.forRoot()],
    });
    const fixture = TestBed.createComponent(SubSchemeTypeComponent);
    const schema = container as SchemaObject;
    fixture.componentRef.setInput('rowData', {});
    fixture.componentRef.setInput('apiSchemas', [{ name: 'Dog' }]);
    fixture.componentRef.setInput('selectedCol', schema);
    fixture.componentRef.setInput(
      'selectedArrayItems',
      schema.items ?? schema.additionalProperties,
    );
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  };
  const stored = (schema: object) => JSON.parse(JSON.stringify(schema));
  const leaveEveryField = async (
    fixture: Awaited<ReturnType<typeof create>>,
  ) => {
    fixture.detectChanges();
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement)
      .querySelectorAll('input')
      .forEach((input) => input.dispatchEvent(new Event('blur')));
  };
  const select = async (container: object, name: string) => {
    const component = (await create(container)).componentInstance;
    component.selectedType = { name };
    component.onTypeSelect();
    return stored(container);
  };

  it('changes the item type and keeps the array keywords', async () => {
    const array = {
      type: 'array',
      minItems: 2,
      items: { type: 'string', pattern: '^a', description: 'd' },
    };

    expect(await select(array, 'integer')).toEqual({
      type: 'array',
      minItems: 2,
      items: { type: 'integer', description: 'd' },
    });
  });

  it('changes the value type of a dictionary, not the dictionary', async () => {
    const dictionary = {
      type: 'object',
      additionalProperties: { type: 'string' },
    };

    expect(await select(dictionary, 'dictionary')).toEqual({
      type: 'object',
      additionalProperties: { type: 'object', additionalProperties: {} },
    });
  });

  it('offers one item type in 3.0, and keeps the other keywords of a type list', async () => {
    const array = {
      type: 'array',
      items: { type: ['string', 'integer'], minimum: 1, maxLength: 3 },
    };
    const fixture = await create(array);
    const component = fixture.componentInstance;
    const toggle = () => fixture.debugElement.query(By.css('#isMultiselect'));
    expect(toggle()).not.toBeNull();

    spyOn(
      TestBed.inject(ApiDataService),
      'getSelectedSwaggerSpecValue',
    ).and.returnValue({ openapi: '3.0.3', paths: {} });
    fixture.detectChanges();
    expect(toggle()).toBeNull();
    expect(component.listedTypes).toBe('string or integer');

    component.selectedType = { name: 'integer' };
    component.onTypeSelect();
    await leaveEveryField(fixture);

    expect(stored(array)).toEqual({
      type: 'array',
      items: { type: 'integer', minimum: 1, maxLength: 3 },
    });
  });

  it('saves a selected model, listed without searching', async () => {
    const array = { type: 'array', items: { type: 'string', pattern: '^a' } };
    const component = (await create(array)).componentInstance;

    expect(component.filteredSchemas.map(({ name }) => name)).toEqual(['Dog']);
    component.onSchemeSelect(component.filteredSchemas[0]);

    expect(stored(array)).toEqual({
      type: 'array',
      items: { $ref: '#/components/schemas/Dog' },
    });
  });

  it('opens items that have no plain type', async () => {
    for (const [items, name] of [
      [{ $ref: '#/components/schemas/Dog' }, 'Dog'],
      [{ enum: ['a'] }, 'enum'],
      [{ type: ['string', 'null'] }, 'string'],
    ] as const) {
      TestBed.resetTestingModule();
      const fixture = await create({ type: 'array', items });

      expect(fixture.componentInstance.selectedType).toEqual({ name });
    }
  });

  it('writes enum items with the typed value', async () => {
    const array = { type: 'array', items: { type: 'string' } };
    const fixture = await create(array);
    const component = fixture.componentInstance;
    component.selectedType = { name: 'enum' };
    component.onTypeSelect();
    expect(stored(array)).toEqual({ type: 'array', items: { type: 'string' } });

    component.addEnumValue();
    fixture.detectChanges();
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[placeholder="SCHEME_OVERLAY.ENTER_ENUM_VALUE"]',
    ) as HTMLInputElement;
    input.value = 'x';
    input.dispatchEvent(new Event('input'));

    expect(stored(array)).toEqual({ type: 'array', items: { enum: ['x'] } });
  });

  it('gives the picker inside it the items, not the outer schema', async () => {
    const array = {
      type: 'array',
      items: { type: 'array', items: { type: 'string' } },
    };
    const fixture = await create(array);

    const inner = fixture.debugElement.query(
      By.directive(SubSchemeTypeComponent),
    ).componentInstance as SubSchemeTypeComponent;
    inner.selectedType = { name: 'integer' };
    inner.onTypeSelect();

    expect(stored(array)).toEqual({
      type: 'array',
      items: { type: 'array', items: { type: 'integer' } },
    });
  });

  it('keeps the limits of nullable items when the fields are left', async () => {
    for (const items of [
      { type: ['number', 'null'], minimum: 1, maximum: 5, multipleOf: 2 },
      { type: ['array', 'null'], minItems: 2, maxItems: 4, items: {} },
      { type: ['integer', 'null'], minimum: 1 },
      { type: ['string', 'null'], minLength: 1 },
    ]) {
      TestBed.resetTestingModule();
      const array = { type: 'array', items };
      const before = stored(array);

      await leaveEveryField(await create(array));

      expect(stored(array)).toEqual(before);
    }
  });

  it('shows a nullable boolean as it is', async () => {
    const component = (
      await create({
        type: 'array',
        items: { type: ['boolean', 'null'], default: true },
      })
    ).componentInstance;

    expect(component.defaultBoolean).toEqual({ name: 'true' });
    expect(component.isNullableBoolean).toBeTrue();
  });

  it('shows a nullable object with properties as nullable', async () => {
    const component = (
      await create({
        type: 'array',
        items: { type: ['object', 'null'], properties: { a: {} } },
      })
    ).componentInstance;

    expect(component.isNullableObject).toBeTrue();
  });

  it('reads and writes nullable for the items of a 3.0 document', async () => {
    spyOn(
      ApiDataService.prototype,
      'getSelectedSwaggerSpecValue',
    ).and.returnValue({ openapi: '3.0.3', paths: {} });
    for (const [type, field] of [
      ['string', 'isNullableString'],
      ['integer', 'isNullableInteger'],
      ['number', 'isNullableNumber'],
      ['boolean', 'isNullableBoolean'],
      ['array', 'isNullableArray'],
      ['object', 'isNullableObject'],
    ] as const) {
      TestBed.resetTestingModule();
      const array = { type: 'array', items: { type, nullable: true } };
      const component = (await create(array)).componentInstance;
      expect(component[field]).withContext(type).toBeTrue();

      component.onFieldChange(field, false);
      expect(stored(array)).toEqual({ type: 'array', items: { type } });

      component.onFieldChange(field, true);
      expect(stored(array)).toEqual({
        type: 'array',
        items: { type, nullable: true },
      });
    }
  });

  it('forgets the multi-select of the schema shown before', async () => {
    const first = { type: 'array', items: { type: 'integer' } };
    const fixture = await create(first);
    const component = fixture.componentInstance;
    component.onMultislectChange(true);
    component.onSelectedMultipleTypesChange([
      { name: 'integer' },
      { name: 'string' },
    ]);
    component.exclusiveMinMultiselect = true;
    component.onFieldChange('minimumMultiselect', '10');
    component.minimumMultiselect = 10;

    const second: SchemaObject = {
      type: 'array',
      items: { type: 'integer', minimum: 50, maximum: 60 },
    };
    fixture.componentRef.setInput('selectedCol', second);
    fixture.componentRef.setInput('selectedArrayItems', second.items);
    await leaveEveryField(fixture);

    expect(component.isMultiselect).toBeFalse();
    expect(component.selectedMultipleTypes).toEqual([]);
    expect(component.temporaryMultiSelectMenu).toEqual([]);
    expect(stored(second)).toEqual({
      type: 'array',
      items: { type: 'integer', minimum: 50, maximum: 60 },
    });
  });

  it('fills the multi-select from items with several types', async () => {
    const array = {
      type: 'array',
      items: {
        type: ['integer', 'string', 'null'],
        minimum: 1,
        maxLength: 3,
        readOnly: true,
      },
    };
    const before = stored(array);
    const fixture = await create(array);
    const component = fixture.componentInstance;

    expect(component.isMultiselect).toBeTrue();
    expect(component.selectedType).toBeUndefined();
    expect(component.selectedMultipleTypes).toEqual([
      { name: 'integer' },
      { name: 'string' },
    ]);
    expect(component.minimumMultiselect).toBe(1);
    expect(component.stringMultiselectMaxLength).toBe(3);
    expect(component.selectedMultiselectBehavior).toEqual({ name: 'ReadOnly' });
    expect(component.isNullableMultiselect).toBeTrue();

    await leaveEveryField(fixture);
    expect(stored(array)).toEqual(before);
  });

  it('keeps the keywords of every type that stays listed', async () => {
    const object = { properties: { a: {} }, required: ['a'] };
    const items = { items: { type: 'string' }, minItems: 1 };
    const cases: [object, string[], object][] = [
      [
        { type: 'object', ...object },
        ['object', 'string'],
        { type: ['object', 'string'], ...object },
      ],
      [
        { type: 'array', ...items },
        ['array', 'string'],
        { type: ['array', 'string'], ...items },
      ],
      [
        { type: 'integer', minimum: 0, default: 1 },
        ['integer', 'string'],
        { type: ['integer', 'string'], minimum: 0, default: 1 },
      ],
      [
        { type: ['string', 'null'], minLength: 1 },
        ['string', 'integer'],
        { type: ['string', 'integer', 'null'], minLength: 1 },
      ],
      [
        { type: ['object', 'string'], ...object, minLength: 1 },
        ['string'],
        { type: 'string', minLength: 1 },
      ],
    ];
    for (const [before, names, after] of cases) {
      for (const outer of [
        { type: 'array', key: 'items' },
        { type: 'object', key: 'additionalProperties' },
      ]) {
        TestBed.resetTestingModule();
        const container = {
          type: outer.type,
          [outer.key]: structuredClone(before),
        };
        const fixture = await create(container);
        fixture.componentInstance.onMultislectChange(true);
        fixture.componentInstance.onSelectedMultipleTypesChange(
          names.map((name) => ({ name })),
        );
        await leaveEveryField(fixture);

        expect(stored(container)).toEqual({
          type: outer.type,
          [outer.key]: after,
        });
      }
    }
  });
});
