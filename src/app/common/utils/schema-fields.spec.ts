import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';
import {
  clearTypeKeywords,
  combineWith,
  unpackMember,
  setTypeList,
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

describe('setTypeList', () => {
  const own: Record<string, SchemaObject> = {
    object: {
      properties: { a: {} },
      required: ['a'],
      additionalProperties: {},
      minProperties: 0,
      maxProperties: 9,
    },
    array: { items: {}, minItems: 0, maxItems: 9, uniqueItems: true },
    integer: {
      minimum: 0,
      maximum: 9,
      exclusiveMinimum: 0,
      exclusiveMaximum: 9,
      multipleOf: 3,
    },
    string: { pattern: '^a', minLength: 0, maxLength: 9 },
  };
  const change = (schema: SchemaObject, names: string[]) => {
    const copy = structuredClone(schema);
    setTypeList(copy, names);
    return copy;
  };

  for (const [type, keywords] of Object.entries(own)) {
    const common: SchemaObject = {
      format: 'f',
      enum: ['a'],
      example: 'a',
      default: 'a',
      readOnly: true,
      deprecated: true,
      description: 'd',
    };
    it(`removes nothing when a type is added to ${type}`, () => {
      const schema = { ...common, ...keywords };

      expect(change({ type, ...schema }, [type, 'boolean'])).toEqual({
        type: [type, 'boolean'],
        ...schema,
      });
    });

    for (const other of Object.keys(own).filter((name) => name !== type)) {
      it(`removes only what belongs to ${type} beside ${other}`, () => {
        const schema = { type: [type, other], ...common, ...keywords };

        expect(change({ ...schema, ...own[other] }, [other])).toEqual({
          type: other,
          readOnly: true,
          deprecated: true,
          description: 'd',
          ...own[other],
        });
      });
    }
  }

  it('keeps a combined schema and a reference beside the type', () => {
    for (const beside of [{ allOf: [{}] }, { $ref: '#/a' }]) {
      const one = { type: 'object', ...beside };
      const two = { type: ['object', 'string'], ...beside };

      expect(change(one, ['object', 'string'])).toEqual(two);
      expect(change(two, ['object'])).toEqual(one);
    }
  });

  it('keeps the limits of a number while integer is still listed', () => {
    const schema = { type: ['number', 'integer'], minimum: 1 };

    expect(change(schema, ['integer'])).toEqual({
      type: 'integer',
      minimum: 1,
    });
  });

  it('keeps null in every form', () => {
    expect(change({ type: ['string', 'null'] }, ['string', 'integer'])).toEqual(
      { type: ['string', 'integer', 'null'] },
    );
    const extension = { 'x-nullable': true } as unknown as SchemaObject;
    expect(
      change({ type: ['string', 'integer'], ...extension }, ['integer']),
    ).toEqual({ type: 'integer', ...extension });
  });

  it('removes nothing from a schema that has no type yet', () => {
    for (const schema of [{ enum: ['a'] }, { properties: { a: {} } }]) {
      expect(change(schema, ['string'])).toEqual({ type: 'string', ...schema });
    }
  });

  it('replaces a combined schema', () => {
    expect(change({ allOf: [{}] }, ['string'])).toEqual({ type: 'string' });
  });

  it('replaces a reference, and leaves no type behind when all are unticked', () => {
    expect(change({ $ref: '#/a' }, ['string'])).toEqual({ type: 'string' });
    expect(change({ type: ['string', 'null'] }, [])).toEqual({});
  });
});

describe('clearTypeKeywords', () => {
  it('clears the keywords of the type itself for a new single type', () => {
    const schema = {
      type: 'object',
      additionalProperties: {},
      nullable: true,
      pattern: '^a',
    };
    clearTypeKeywords(schema);

    expect(schema as SchemaObject).toEqual({ type: 'object' });
  });
});

describe('combineWith', () => {
  const ways = ['allOf', 'anyOf', 'oneOf'] as const;
  const cat = { $ref: '#/components/schemas/Cat' };
  const dog = { $ref: '#/components/schemas/Dog' };

  for (const from of ways) {
    for (const to of ways) {
      it(`keeps the members and the texts from ${from} to ${to}`, () => {
        const texts = { title: 't', description: 'd', deprecated: true };
        const schema: SchemaObject = { ...texts, [from]: [dog, cat] };

        expect(combineWith(schema, to)).toBe(from !== to);
        expect(schema).toEqual({ ...texts, [to]: [dog, cat] });
      });
    }
  }

  it('makes a reference the first member, also beside a list', () => {
    for (const list of [{}, { allOf: [] }, { allOf: [dog] }]) {
      for (const way of ways) {
        const schema: SchemaObject = { ...cat, description: 'd', ...list };
        combineWith(schema, way);
        expect(schema as object).toEqual({
          description: 'd',
          [way]: [cat, ...(list.allOf ?? [])],
        });
      }
    }
  });

  const outer = {
    title: 't',
    description: 'd',
    deprecated: true,
    readOnly: true,
    'x-row': { id: 'r' },
  };
  const types = {
    object: {
      type: 'object',
      properties: { city: { type: 'string' } },
      required: ['city'],
      patternProperties: { '^x-': {} },
      additionalProperties: false,
      nullable: true,
    },
    array: { type: 'array', prefixItems: [{}], items: false },
    string: { type: 'string', minLength: 0, default: 'a' },
    enum: { type: 'string', enum: ['a'], 'x-nullable': true },
    dictionary: { type: 'object', additionalProperties: {} },
  };

  for (const [name, type] of Object.entries(types)) {
    it(`makes ${name} a member with all that belongs to it, and back`, () => {
      const schema = { ...outer, ...type } as unknown as SchemaObject;

      expect(combineWith(schema, 'oneOf')).toBeTrue();
      expect(schema as object).toEqual({ ...outer, oneOf: [type] });

      expect(unpackMember(schema, name)).toBeTrue();
      expect(schema as object).toEqual({ ...outer, ...type });
    });
  }

  it('starts with an empty list without a type', () => {
    const schema: SchemaObject = { description: 'd' };
    combineWith(schema, 'anyOf');
    expect(schema).toEqual({ description: 'd', anyOf: [] });
  });
});

describe('unpackMember', () => {
  it('leaves every other combined schema alone', () => {
    const text = { type: 'string' };
    for (const schema of [
      { allOf: [text, text] },
      { allOf: [] },
      { allOf: [{ $ref: '#/a' }] },
      { allOf: [{ type: 'integer' }] },
      { allOf: [{ type: ['string', 'integer'] }] },
      { minLength: 1, allOf: [{ type: 'string', minLength: 2 }] },
      { type: 'object' },
    ] as SchemaObject[]) {
      const before = structuredClone(schema);
      expect(unpackMember(schema, 'string')).toBeFalse();
      expect(schema).toEqual(before);
    }
  });
});
