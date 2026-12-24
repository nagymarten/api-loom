import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';
import {
  allowsTypeList,
  isNullable,
  keepOneType,
  limitOf,
  NullKeyword,
  nullKeywordOf,
  setSchemaField,
} from './schema-fields';

describe('setSchemaField', () => {
  const edit = (
    schema: object,
    field: string,
    value: unknown,
    {
      form = {},
      numericExclusive = false,
      nullKeyword = 'type' as NullKeyword,
    } = {},
  ) => {
    const edited = structuredClone(schema) as SchemaObject;
    setSchemaField(edited, field, value, form, numericExclusive, nullKeyword);
    return edited as unknown;
  };
  const integer = { type: 'integer', minimum: 1, maximum: 10 };

  it('removes a keyword when its field is emptied', () => {
    const schema = {
      type: 'string',
      default: 'a',
      pattern: '^a',
      minLength: 1,
    };

    expect(edit(schema, 'defaultString', '')).toEqual({
      type: 'string',
      pattern: '^a',
      minLength: 1,
    });
    expect(edit({ pattern: '^a' }, 'stringPattern', '')).toEqual({});
    expect(edit({ minLength: 1 }, 'stringMinLength', '')).toEqual({});
  });

  ['allowAdditionalProperties', 'allowMultiselectAdditionalProperties'].forEach(
    (field) => {
      it(`never replaces or removes a schema with ${field}`, () => {
        for (const additionalProperties of [{ type: 'integer' }, {}]) {
          const schema = { type: ['object', 'null'], additionalProperties };

          expect(edit(schema, field, false)).toEqual(schema);
          expect(edit(schema, field, true)).toEqual(schema);
        }
      });
    },
  );

  it('reports no change for an untouched field', () => {
    const schema: SchemaObject = { type: 'integer', minimum: 0, default: 0 };

    const change = (field: string, value: string) =>
      setSchemaField(schema, field, value, {}, true, 'type');

    expect(change('minimumInteger', '0')).toBeFalse();
    expect(change('maximumInteger', '')).toBeFalse();
    expect(change('defaultInteger', '0')).toBeFalse();
    expect(schema).toEqual({ type: 'integer', minimum: 0, default: 0 });
  });

  it('writes the maximum, and a limit that was not there', () => {
    expect(edit(integer, 'maximumInteger', '20')).toEqual({
      ...integer,
      maximum: 20,
    });
    expect(edit({ type: 'number' }, 'minimumNumber', '0')).toEqual({
      type: 'number',
      minimum: 0,
    });
  });

  it('writes an exclusive limit in the form of the version', () => {
    const v31 = { numericExclusive: true };

    expect(edit({ minimum: 5 }, 'exclusiveMinInteger', true)).toEqual({
      minimum: 5,
      exclusiveMinimum: true,
    });
    expect(edit({ minimum: 5 }, 'exclusiveMinInteger', true, v31)).toEqual({
      exclusiveMinimum: 5,
    });

    const exclusive = { minimum: 5, exclusiveMinimum: true };
    expect(edit(exclusive, 'exclusiveMinInteger', false)).toEqual({
      minimum: 5,
    });
    expect(
      edit({ exclusiveMinimum: 5 }, 'exclusiveMinInteger', false, v31),
    ).toEqual({ minimum: 5 });
  });

  it('keeps the exclusive toggle when the limit is entered after it', () => {
    const options = {
      form: { exclusiveMaxNumber: true },
      numericExclusive: true,
    };

    expect(edit({}, 'maximumNumber', '3', options)).toEqual({
      exclusiveMaximum: 3,
    });
  });

  it('stores numbers for number types and text for the others', () => {
    expect(edit(integer, 'exampleInteger', '7')).toEqual({
      ...integer,
      example: 7,
    });
    expect(edit({ type: 'string' }, 'exampleString', '7')).toEqual({
      type: 'string',
      example: '7',
    });
  });

  it('uses the OpenAPI keywords for objects', () => {
    expect(edit({}, 'maxDictionaryProperties', '4')).toEqual({
      maxProperties: 4,
    });
    expect(edit({}, 'allowAdditionalProperties', false)).toEqual({
      additionalProperties: false,
    });
    expect(
      edit({ additionalProperties: false }, 'allowAdditionalProperties', true),
    ).toEqual({});
  });

  it('removes the format on None', () => {
    expect(
      edit({ format: 'date' }, 'selectedStringFormat', { name: 'None' }),
    ).toEqual({});
  });

  it('sets the behavior and the flags', () => {
    expect(
      edit({ readOnly: true }, 'selectedStringBehavior', { name: 'WriteOnly' }),
    ).toEqual({ writeOnly: true });
    expect(edit({}, 'deprecated', true)).toEqual({ deprecated: true });
    expect(edit({ deprecated: true }, 'deprecated', false)).toEqual({});
    expect(edit({}, 'uniqueArrayItems', true)).toEqual({ uniqueItems: true });
    expect(edit({ type: 'string' }, 'isNullableString', true)).toEqual({
      type: ['string', 'null'],
    });
  });

  const documents = [
    [{ swagger: '2.0' }, 'x-nullable', { type: 'string', 'x-nullable': true }],
    [{ openapi: '3.0.3' }, 'nullable', { type: 'string', nullable: true }],
    [{ openapi: '3.1.0' }, 'type', { type: ['string', 'null'] }],
  ] as const;

  documents.forEach(([version, nullKeyword, nullable]) => {
    const name = Object.entries(version).flat().join(' ');
    const others = {
      format: 'email',
      minLength: 0,
      default: '',
      'x-keep': { id: 'k' },
    };

    it(`switches null on and off in ${name} and keeps the other keywords`, () => {
      const spec = version as unknown as ExtendedSwaggerSpec;
      expect(nullKeywordOf(spec)).toBe(nullKeyword);

      const plain = { type: 'string', ...others };
      const on = edit(plain, 'isNullableString', true, { nullKeyword });

      expect(on).toEqual({ ...others, ...nullable });
      expect(isNullable(on as SchemaObject, nullKeyword)).toBeTrue();
      expect(
        edit(on as object, 'isNullableString', false, { nullKeyword }),
      ).toEqual(plain);
    });

    it(`switches off a list with null in ${name}`, () => {
      const list = { type: ['string', 'null'], ...others };

      expect(isNullable(list, nullKeyword)).toBeTrue();
      expect(edit(list, 'isNullableString', false, { nullKeyword })).toEqual({
        type: 'string',
        ...others,
      });
    });
  });

  it('knows a version that is written as a number', () => {
    const keywordOf = (json: string) => nullKeywordOf(JSON.parse(json));

    expect(keywordOf('{"openapi": 3.0}')).toBe('nullable');
    expect(keywordOf('{"openapi": 3.1}')).toBe('type');
    expect(keywordOf('{"swagger": 2.0}')).toBe('x-nullable');
    expect(keywordOf('{}')).toBe('type');
  });

  it('reads nullable only where the version has it', () => {
    expect(isNullable({ type: 'string', nullable: true }, 'type')).toBeFalse();
    expect(
      isNullable({ type: 'string', nullable: false }, 'nullable'),
    ).toBeFalse();
  });

  it('reads a limit from either keyword', () => {
    expect(limitOf({ minimum: 0, exclusiveMinimum: true }, 'minimum')).toBe(0);
    expect(limitOf({ exclusiveMinimum: 3 }, 'minimum')).toBe(3);
    expect(limitOf({}, 'maximum')).toBeNull();
  });
});

describe('keepOneType', () => {
  it('keeps every other keyword, also nullable: false', () => {
    const schema: SchemaObject = {
      type: ['string', 'array'],
      nullable: false,
      maxLength: 3,
    };

    expect(keepOneType(schema, 'array')).toBeTrue();
    expect(schema).toEqual({
      type: 'array',
      items: {},
      nullable: false,
      maxLength: 3,
    });
  });

  it('leaves a schema alone that does not list the type beside another', () => {
    for (const type of ['string', ['string', 'null'], ['integer', 'number']]) {
      const schema: SchemaObject = { type };
      expect(keepOneType(schema, 'string')).toBeFalse();
      expect(schema).toEqual({ type });
    }
  });
});

describe('allowsTypeList', () => {
  it('is false for OpenAPI 3.0 only', () => {
    const allows = (version: object) =>
      allowsTypeList({ ...version, paths: {} });

    expect(allows({ openapi: '3.0.3' })).toBeFalse();
    expect(allows({ openapi: '3.1.0' })).toBeTrue();
    expect(allows({ swagger: '2.0' })).toBeTrue();
  });
});
