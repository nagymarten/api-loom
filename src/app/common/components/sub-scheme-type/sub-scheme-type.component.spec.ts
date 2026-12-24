import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaObject } from '../../../models/swagger.types';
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
});
