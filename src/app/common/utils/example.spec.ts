import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';
import { exampleOf } from './example';

describe('exampleOf', () => {
  const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
  const example = (
    schema: object,
    schemas: Record<string, SchemaObject> = {},
  ) =>
    exampleOf(
      schema as SchemaObject,
      { openapi: '3.0.3', components: { schemas } } as ExtendedSwaggerSpec,
    );
  const City = { type: 'object', properties: { zip: { type: 'integer' } } };

  it('takes a given example, also a falsy one, then the default or enum', () => {
    expect(example({ type: 'boolean', example: false })).toBeFalse();
    expect(example({ type: 'integer', default: 0, enum: [1] })).toBe(0);
    expect(example({ type: 'string', enum: ['x', 'y'] })).toBe('x');
  });

  it('follows references in properties and arrays', () => {
    const schema = {
      type: 'object',
      properties: { city: ref('City'), all: { items: ref('City') } },
    };

    expect(example(schema, { City })).toEqual({
      city: { zip: 0 },
      all: [{ zip: 0 }],
    });
    expect(example(ref('Missing'))).toEqual({});
  });

  it('merges allOf and takes the first of oneOf and anyOf', () => {
    const own = { properties: { name: { type: 'string' } } };

    expect(example({ allOf: [ref('City')], ...own }, { City })).toEqual({
      zip: 0,
      name: 'string_example',
    });
    expect(example({ oneOf: [{ type: 'integer' }, ref('City')] })).toBe(0);
    expect(example({ anyOf: [ref('City')] }, { City })).toEqual({ zip: 0 });
  });

  it('takes the type next to null, and an object without a type', () => {
    expect(example({ type: ['null', 'integer'] })).toBe(0);
    expect(example({ properties: { a: { type: 'boolean' } } })).toEqual({
      a: true,
    });
  });

  it('ends at a model that references itself', () => {
    const Node = { type: 'object', properties: { next: ref('Node') } };

    expect(example(ref('Node'), { Node })).toEqual({ next: {} });
  });

  it('ends in a document whose references multiply', () => {
    const names = Array.from({ length: 20 }, (_, i) => `M${i}`);
    const properties = Object.fromEntries(names.map((n) => [n, ref(n)]));
    const schemas = Object.fromEntries(
      names.map((n) => [n, { type: 'object', properties }]),
    );

    expect(JSON.stringify(example(ref('M0'), schemas)).length).toBeLessThan(
      500_000,
    );
  });
});
