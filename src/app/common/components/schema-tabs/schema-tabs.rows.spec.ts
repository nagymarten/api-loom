import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { MessageService, TreeNode } from 'primeng/api';
import { SchemaObject } from '../../../models/swagger.types';
import { ApiDataService } from '../../../services/api-data.service';
import { SchemaTabsComponent } from './schema-tabs.component';

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

describe('SchemaTabsComponent rows', () => {
  const rowsOf = (schema: SchemaObject): TreeNode[] => {
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: {} }],
    });
    const translate = { setDefaultLang: () => undefined, use: () => undefined };
    const component = TestBed.runInInjectionContext(
      () =>
        new SchemaTabsComponent(
          {} as MessageService,
          translate as unknown as TranslateService,
        ),
    );
    const Address = { type: 'object', properties: { city: { type: 'string' } } };
    component.nameOfId = 'myappika';
    component.apiDataService = {
      getSelectedSwaggerSpecValue: () => ({
        openapi: '3.0.0',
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

  it('ends at a model that references itself', () => {
    const rows = rowsOf({
      type: 'object',
      properties: { parent: ref('Order'), next: ref('Order') },
    });

    expect(names(rows)).toEqual(['parent', 'next']);
    expect(rows[1].children).toEqual([]);
  });
});
