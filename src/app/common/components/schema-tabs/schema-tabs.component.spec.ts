import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { SchemaObject, SchemaRow } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { SchemaTabsComponent } from './schema-tabs.component';

const id = (value: string) => ({ 'x-myappika': { id: value } });
const row = (uniqueId: string, name = '') =>
  ({ uniqueId, name }) as unknown as SchemaRow;

describe('SchemaTabsComponent property edits', () => {
  let component: SchemaTabsComponent;
  let schema: SchemaObject;
  let saved: jasmine.Spy;
  let toast: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: {} }],
    });
    toast = jasmine.createSpy('add');
    const translate = {
      setDefaultLang: () => undefined,
      use: () => undefined,
      instant: (key: string) => key,
    };
    component = TestBed.runInInjectionContext(
      () =>
        new SchemaTabsComponent(
          { add: toast } as unknown as MessageService,
          translate as unknown as TranslateService,
        ),
    );
    component.nameOfId = 'myappika';
    component.apiDataService = {
      getSelectedSwaggerSpecValue: () => null,
    } as unknown as ApiDataService;

    schema = {
      type: 'object',
      required: ['name', 'tags'],
      properties: {
        name: { type: 'string', ...id('name') },
        tags: {
          type: 'array',
          items: {
            type: 'object',
            required: ['key'],
            properties: { key: { type: 'string', ...id('key') } },
          },
          ...id('tags'),
        },
      },
      allOf: [
        { properties: { extra: { type: 'string', ...id('extra') } } },
        { type: 'object', ...id('member') },
      ],
    };
    component.selectedSchema = schema;
    saved = jasmine.createSpy('saved');
    component.deleteRowEvent.subscribe(saved);
  });

  it('renames a property in place, also in required', () => {
    component.updateSchemaField('title', row('name'));

    expect(Object.keys(schema.properties!)).toEqual(['title', 'tags']);
    expect(schema.required).toEqual(['title', 'tags']);
    expect(saved).toHaveBeenCalledTimes(1);
  });

  it('renames a property of an array item', () => {
    component.updateSchemaField('id', row('key'));

    const items = schema.properties!['tags'].items!;
    expect(Object.keys(items.properties!)).toEqual(['id']);
    expect(items.required).toEqual(['id']);
  });

  it('finds and updates a property of a nullable array item', () => {
    schema.properties!['tags'].type = ['array', 'null'];
    const key = schema.properties!['tags'].items!.properties!['key'];

    expect(component.findFieldInSchema({ uniqueId: 'key' }, schema)).toBe(key);
    expect(
      component.updateFieldInSchemaById(
        { type: 'integer', ...id('key') },
        schema,
      ),
    ).toBeTrue();
    expect(key.type).toBe('integer');
  });

  it('keeps both properties when the new name is taken', () => {
    component.updateSchemaField('tags', row('name'));

    expect(Object.keys(schema.properties!)).toEqual(['name', 'tags']);
    expect(saved).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalled();
  });

  it('drops a deleted property from required', () => {
    component.onDeleteClick(row('name'));
    component.onDeleteClick(row('key'));

    expect(schema.required).toEqual(['tags']);
    expect(schema.properties!['tags'].items!.required).toBeUndefined();
    expect(saved).toHaveBeenCalledTimes(2);
  });

  it('saves a required toggle inside allOf and leaves no empty list', () => {
    component.onInfoClick(row('extra'));
    expect(schema.allOf![0].required).toEqual(['extra']);

    component.onInfoClick(row('extra'));
    expect(schema.allOf![0].required).toBeUndefined();
    expect(saved).toHaveBeenCalledTimes(2);
  });

  describe('adding a property', () => {
    const add = (value: SchemaObject) => {
      component.selectedSchema = {
        ...structuredClone(value),
        ...id('root'),
      } as SchemaObject;
      component.fetchModelDetails();
      component.handleAddScheme({} as Event, row('root'));
      return JSON.parse(
        JSON.stringify(component.selectedSchema, (key, part) =>
          key === 'x-myappika' ? undefined : part,
        ),
      );
    };
    const text = { type: 'string' };

    it('leaves additionalProperties as it is', () => {
      const open = { additionalProperties: true as unknown as SchemaObject };

      expect(add({ type: 'object', properties: { a: text }, ...open })).toEqual(
        {
          type: 'object',
          properties: { a: text, '': text },
          ...open,
        },
      );
      expect(add({ type: 'object', additionalProperties: text })).toEqual({
        type: 'object',
        properties: { '': text },
        additionalProperties: text,
      });
    });

    it('adds to the object that an array or a dictionary holds', () => {
      const object = { type: 'object', properties: { a: text } };
      const extended = { type: 'object', properties: { a: text, '': text } };

      expect(add({ type: 'array', items: object })).toEqual({
        type: 'array',
        items: extended,
      });
      expect(add({ type: 'object', additionalProperties: object })).toEqual({
        type: 'object',
        additionalProperties: extended,
      });
    });

    it('adds a member to a combined schema', () => {
      expect(add({ oneOf: [text] })).toEqual({ oneOf: [text, text] });
    });

    it('keeps an added property that has no name yet', () => {
      const unnamed = { type: 'integer' };

      expect(add({ type: 'object', properties: { '': unnamed } })).toEqual({
        type: 'object',
        properties: { '': unnamed },
      });
      expect(saved).not.toHaveBeenCalled();
    });
  });

  it('saves the removal of an allOf member', () => {
    component.onDeleteClick(row('member'));

    expect(schema.allOf!.length).toBe(1);
    expect(saved).toHaveBeenCalledTimes(1);
  });
});
