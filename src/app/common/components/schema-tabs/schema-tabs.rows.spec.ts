import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { MessageService, TreeNode } from 'primeng/api';
import { SchemaObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { combineWith } from '../../utils/schema-fields';
import { SchemaTabsComponent } from './schema-tabs.component';

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

describe('SchemaTabsComponent rows', () => {
  let component: SchemaTabsComponent;
  const rowsOf = (schema: SchemaObject, version = '3.0.0'): TreeNode[] => {
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: {} }],
    });
    const translate = { setDefaultLang: () => undefined, use: () => undefined };
    component = TestBed.runInInjectionContext(
      () =>
        new SchemaTabsComponent(
          {} as MessageService,
          translate as unknown as TranslateService,
        ),
    );
    const Address = {
      type: 'object',
      properties: { city: { type: 'string' } },
    };
    component.nameOfId = 'myappika';
    component.apiDataService = {
      getSelectedSwaggerSpecValue: () => ({
        ...(version === '2.0' ? { swagger: version } : { openapi: version }),
        paths: {},
        components: { schemas: { Address, Order: schema } },
      }),
    } as unknown as ApiDataService;
    component.selectedSchema = schema;

    component.fetchModelDetails();

    return component.jsonTree[0].children!;
  };
  const names = (rows: TreeNode[]) => rows.map(({ data }) => data.name);

  it('lists every property that references the same model', () => {
    const rows = rowsOf({
      type: 'object',
      properties: { billing: ref('Address'), shipping: ref('Address') },
    });

    expect(names(rows)).toEqual(['billing', 'shipping']);
    expect(rows.map(({ data }) => data.type)).toEqual(['Address', 'Address']);
  });

  const targets = (rows: TreeNode[]) => rows.map(({ data }) => data.refModel);
  const elsewhere = { $ref: 'other.yaml#/components/schemas/Address' };

  for (const way of ['allOf', 'oneOf', 'anyOf'] as const) {
    it(`links a member of ${way} to its model`, () => {
      const members = [ref('Address'), ref('Missing'), elsewhere];
      const rows = rowsOf({ [way]: members } as SchemaObject);

      expect(targets(rows)).toEqual(['Address', undefined, undefined]);
    });
  }

  it('links a property to its model, not to one of another file', () => {
    const rows = rowsOf({
      type: 'object',
      properties: { a: ref('Address'), b: ref('Missing'), c: elsewhere },
    });

    expect(targets(rows)).toEqual(['Address', undefined, undefined]);
  });

  it('lists a reference that is not in the document', () => {
    const rows = rowsOf({
      type: 'object',
      properties: { ext: { $ref: 'other.yaml#/Foo' } },
    });

    expect(names(rows)).toEqual(['ext']);
  });

  it('lists properties without a type or with an unknown one', () => {
    const rows = rowsOf({
      type: 'object',
      properties: { anything: { description: 'x' }, upload: { type: 'file' } },
    });

    expect(names(rows)).toEqual(['anything', 'upload']);
    expect(rows.map(({ data }) => data.type)).toEqual(['any', 'file']);
  });

  it('lists every member of a combined schema', () => {
    const rows = rowsOf({
      oneOf: [ref('Address'), ref('Address'), ref('Missing')],
    });

    expect(names(rows)).toEqual(['Address', 'Address', 'Missing']);
  });

  it('lists the members after the way of combining changed', () => {
    const pet: SchemaObject = { oneOf: [ref('Address'), { type: 'string' }] };
    const owner: SchemaObject = ref('Address');
    combineWith(pet, 'anyOf');
    combineWith(owner, 'allOf');

    const rows = rowsOf({ type: 'object', properties: { pet, owner } });

    expect(rows.map(({ data }) => data.type)).toEqual([
      'anyOf {2}',
      'allOf {1}',
    ]);
    expect(rows.map(({ children }) => children!.length)).toEqual([2, 1]);
  });

  [
    { type: ['number', 'null'] },
    { type: ['object', 'null'] },
    { type: ['array', 'null'], items: { type: 'string' } },
    { type: ['string', 'integer'] },
  ].forEach((items) => {
    const list = `[${items.type.join(', ')}]`;

    it(`lists an array property whose items have the type ${list}`, () => {
      const rows = rowsOf({
        type: 'object',
        properties: { values: { type: 'array', items } },
      });

      expect(names(rows)).toEqual(['values']);
    });

    it(`lists an array member of allOf whose items have the type ${list}`, () => {
      const rows = rowsOf({ allOf: [{ type: 'array', items }] });

      expect(rows.length).toBe(1);
    });
  });

  ['array', ['array', 'null']].forEach((type) => {
    it(`lists every row beside an array of ${type} without items`, () => {
      const list = { type: 'array', items: { type } };

      const rows = rowsOf({
        type: 'object',
        properties: { list, combined: { allOf: [list, { type: 'string' }] } },
      });

      expect(names(rows)).toEqual(['list', 'combined']);
      expect(rows[1].children!.length).toBe(2);
    });
  });

  it('lists the fields of objects in a nullable array inside an array', () => {
    const rows = rowsOf({
      type: 'object',
      properties: {
        grid: {
          type: 'array',
          items: {
            type: ['array', 'null'],
            items: {
              type: ['object', 'null'],
              properties: { x: { type: 'number' } },
            },
          },
        },
      },
    });

    expect(names(rows[0].children!)).toEqual(['x']);
  });

  it('adds no properties to a list of types that has object', () => {
    const property = { type: ['object', 'null'] };
    const member = { type: ['object', 'string'] };

    const rows = rowsOf({
      type: 'object',
      properties: { property, combined: { allOf: [member] } },
    });

    expect('properties' in property).toBeFalse();
    expect('properties' in member).toBeFalse();
    expect(rows[0].data.type).toBe('object or null');
    expect(rows[0].data.showAddButton).toBeTrue();
  });

  it('names every type of the items and values, with a button', () => {
    const several = { type: ['string', 'integer'] };
    const text = { type: 'string' };
    const map = { type: 'object', additionalProperties: text };
    const rows = rowsOf({
      type: 'object',
      properties: {
        list: { type: 'array', items: several },
        lists: {
          type: 'object',
          additionalProperties: { type: 'array', items: several },
        },
        maps: { type: 'object', additionalProperties: map },
        listsOfMaps: {
          type: 'object',
          additionalProperties: { type: 'array', items: map },
        },
      },
    });
    const labels = rows.map(({ data }) => data.type);

    expect(labels).toEqual([
      'array[string or integer]',
      'dictionary[string, array[string or integer]]',
      'dictionary[string, dictionary[string, string]]',
      'dictionary[string, array[dictionary[string, string]]]',
    ]);
    labels.forEach((label) =>
      expect(component.isSpecialType(label)).withContext(label).toBeTrue(),
    );
  });

  it('gives no button to an unknown type in a dictionary', () => {
    rowsOf({ type: 'object' });

    expect(component.isSpecialType('dictionary[string, file]')).toBeFalse();
    expect(component.isSpecialType('dictionary[integer, any]')).toBeFalse();
  });

  const nullableIn: Record<string, (schema: SchemaObject) => SchemaObject> = {
    '2.0': (schema) =>
      ({ ...schema, 'x-nullable': true }) as unknown as SchemaObject,
    '3.0.3': (schema) => ({ ...schema, nullable: true }),
    '3.1.0': (schema) => ({ ...schema, type: [schema.type as string, 'null'] }),
  };

  Object.entries(nullableIn).forEach(([version, nullable]) => {
    it(`names null in the types of a ${version} document and keeps their buttons`, () => {
      const text = nullable({ type: 'string', format: 'uuid' });
      const rows = rowsOf(
        nullable({
          type: 'object',
          properties: {
            text,
            list: nullable({ type: 'array', items: text }),
            empty: nullable({ type: 'array', items: {} }),
            map: { type: 'object', additionalProperties: text },
            address: nullable({ type: 'object', properties: { a: {} } }),
          },
        }),
        version,
      );
      const labels = rows.map(({ data }) => data.type);

      expect(labels).toEqual([
        'string<uuid> or null',
        'array[string or null] or null',
        'array or null',
        'dictionary[string, string<uuid> or null]',
        'object or null',
      ]);
      labels.forEach((label) =>
        expect(component.isSpecialType(label)).withContext(label).toBeTrue(),
      );
      expect(component.jsonTree[0].data.name).toContain('object or null {');
    });
  });

  Object.entries(nullableIn).forEach(([version, nullable]) => {
    it(`names null of enums, dictionaries and combined schemas in ${version}`, () => {
      const text = { type: 'string' };
      const map = nullable({ type: 'object', additionalProperties: text });
      const either = nullable({ type: 'object', oneOf: [text, text] });
      const object = nullable({ type: 'object', properties: { a: text } });
      const rows = rowsOf(
        nullable({
          type: 'object',
          properties: {
            status: nullable({ type: 'string', enum: ['a', 'b'] }),
            map,
            maps: { type: 'object', additionalProperties: map },
            lists: {
              type: 'object',
              additionalProperties: nullable({ type: 'array', items: text }),
            },
            either,
          },
        }),
        version,
      );
      const labels = rows.map(({ data }) => data.type);

      expect(labels).toEqual([
        'enum or null',
        'dictionary[string, string] or null',
        'dictionary[string, dictionary[string, string] or null]',
        'dictionary[string, array[string] or null]',
        'oneOf or null {2}',
      ]);
      labels.forEach((label) =>
        expect(component.isSpecialType(label)).withContext(label).toBeTrue(),
      );
      expect(component.jsonTree[0].data.name).toBe('object or null {5}');

      const top = (schema: SchemaObject) => {
        component.selectedSchema = schema;
        component.fetchModelDetails();
        return component.jsonTree[0];
      };
      const status = nullable({ type: 'string', enum: ['a', 'b'] });
      expect(top(status).data.name).toBe('enum or null {2}');
      expect(top(either).data.name).toBe('oneOf or null {2}');
      expect(top(nullable(text)).data.name).toBe('string or null');
      expect(top({ allOf: [object] }).children![0].data.name).toMatch(
        /^object or null/,
      );
    });
  });

  Object.entries(nullableIn).forEach(([version, nullable]) => {
    ['oneOf', 'anyOf', 'allOf'].forEach((keyword) => {
      it(`lists the properties of a nullable object in ${keyword} in ${version}`, () => {
        const inner = { type: 'string' } as SchemaObject;
        const member = nullable({ type: 'object', properties: { inner } });
        const [row] = rowsOf({ [keyword]: [member] } as SchemaObject, version);

        expect(row.data.name).toBe('object or null {1}');
        expect(names(row.children!)).toEqual(['inner']);

        component.updateSchemaField('renamed', row.children![0].data);
        expect(Object.keys(member.properties!)).toEqual(['renamed']);
      });
    });

    it(`lists the members of a nullable combined schema in oneOf in ${version}`, () => {
      const text = { type: 'string' };
      const member = nullable({ type: 'object', allOf: [text, text] });
      const [row] = rowsOf({ oneOf: [member] }, version);

      expect(row.data.name).toBe('allOf or null {2}');
      expect(row.children!.length).toBe(2);
    });
  });

  it('names every type of a member that has properties', () => {
    const [row] = rowsOf(
      {
        oneOf: [
          { type: ['object', 'string'], properties: { inner: {} } },
          { type: ['string', 'null'] },
        ],
      },
      '3.1.0',
    );

    expect(row.data.name).toBe('object or string {1}');
    expect(names(row.children!)).toEqual(['inner']);
  });

  it('counts no types in the top row', () => {
    rowsOf({ type: ['string', 'integer'] });
    expect(component.jsonTree[0].data.name).toBe('string or integer');

    component.selectedSchema = { type: ['null'] };
    component.fetchModelDetails();
    expect(component.jsonTree[0].data.name).toBe('null');
  });

  it('ends at a model that references itself', () => {
    const rows = rowsOf({
      type: 'object',
      properties: { parent: ref('Order'), next: ref('Order') },
    });

    expect(names(rows)).toEqual(['parent', 'next']);
    expect(rows[1].children).toEqual([]);
  });
});
