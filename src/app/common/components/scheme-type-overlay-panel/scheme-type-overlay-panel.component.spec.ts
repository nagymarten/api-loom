import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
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
});
