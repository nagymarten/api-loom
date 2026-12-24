import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { SchemaObject } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { SchemeTypeOverlayPanelComponent } from './scheme-type-overlay-panel/scheme-type-overlay-panel.component';
import { SubSchemeTypeComponent } from './sub-scheme-type/sub-scheme-type.component';

interface Picker {
  enumValues: string[];
  onMarkAsDefault(index: number): void;
  onMarkAsExample(index: number): void;
}

const outer = (schema: SchemaObject): Picker => {
  const translate = { setDefaultLang: () => undefined, use: () => undefined };
  const component = new SchemeTypeOverlayPanelComponent(
    TestBed.inject(ApiDataService),
    translate as unknown as TranslateService,
  );
  component.selectedCol = schema;
  return component;
};

const nested = (schema: SchemaObject): Picker => {
  const component = new SubSchemeTypeComponent(TestBed.inject(ApiDataService));
  component.selectedCol = { type: 'array', items: schema };
  component.selectedArrayItems = schema;
  return component;
};

describe('Marking an enum value that is 0 or false', () => {
  for (const [name, create] of [
    ['type picker', outer],
    ['item type picker', nested],
  ] as const) {
    for (const [type, values] of [
      ['integer', [0, 1]],
      ['boolean', [false, true]],
    ] as const) {
      it(`stores it in the ${name} (${type}), and removes it again`, () => {
        localStorage.clear();
        const schema = { type, enum: [...values] } as unknown as SchemaObject;
        const component = TestBed.runInInjectionContext(() => create(schema));
        component.enumValues = [...values] as unknown as string[];
        const stored = () => JSON.parse(JSON.stringify(schema));

        component.onMarkAsDefault(0);
        component.onMarkAsExample(0);
        expect(stored()).toEqual({
          type,
          enum: values,
          default: values[0],
          example: values[0],
        });

        component.onMarkAsDefault(0);
        component.onMarkAsExample(0);
        expect(stored()).toEqual({ type, enum: values });
      });
    }
  }
});
