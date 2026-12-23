import { Clipboard } from '@angular/cdk/clipboard';
import { MessageService } from 'primeng/api';
import { SchemaObject } from '../../../models/swagger.types';
import { SchemaExamplesComponent } from './schema-examples.component';

describe('SchemaExamplesComponent', () => {
  let component: SchemaExamplesComponent;
  let changed: jasmine.Spy;

  const open = (schema: SchemaObject) => {
    component.selectedSchema = schema;
    component.ngOnChanges();
  };

  const edit = (value: string) =>
    component.saveCurrentExample({
      target: { value },
    } as unknown as Event);

  beforeEach(() => {
    component = new SchemaExamplesComponent(
      {} as Clipboard,
      {} as MessageService,
    );
    changed = jasmine.createSpy('changed');
    component.exampleChanged.subscribe(changed);
  });

  it('changes nothing when a model is only viewed', () => {
    const bare: SchemaObject = { type: 'string' };
    const given: SchemaObject = { type: 'string', examples: ['a'] };

    open(bare);
    open(given);
    edit(component.examplesControl.value!);

    expect(bare).toEqual({ type: 'string' });
    expect(changed).not.toHaveBeenCalled();
  });

  it('saves an edited example at once', () => {
    const schema: SchemaObject = { type: 'string', examples: ['a'] };
    open(schema);

    edit('"b"');

    expect(schema.examples).toEqual(['b']);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('does not carry the previous model example over', () => {
    const next: SchemaObject = { type: 'string' };
    open({ type: 'string', examples: ['a'] });

    open(next);
    edit(component.examplesControl.value!);

    expect(next).toEqual({ type: 'string' });
  });

  it('keeps the single example of a 3.0 or 2.0 document in example', () => {
    for (const spec of [{ openapi: '3.0.3' }, { swagger: '2.0' }]) {
      component.spec = { ...spec, paths: {} };
      const schema: SchemaObject = { type: 'boolean', example: false };
      open(schema);
      expect(component.examplesControl.value).toBe('false');
      expect(component.canAdd).toBeFalse();

      edit('true');
      expect(schema).toEqual({ type: 'boolean', example: true });

      component.deleteExample();
      expect(schema).toEqual({ type: 'boolean' });

      component.generateAndAddExample();
      expect(schema).toEqual({ type: 'boolean', example: true });
    }
  });

  it('generates a new example next to a given one in 3.1', () => {
    component.spec = { openapi: '3.1.0', paths: {} };
    const schema: SchemaObject = { type: 'integer', example: 7 };
    open(schema);

    component.generateAndAddExample();

    expect(schema).toEqual({ type: 'integer', example: 7, examples: [0] });
  });

  it('moves a list out of a 3.0 document when it is edited', () => {
    component.spec = { openapi: '3.0.0', paths: {} };
    const schema: SchemaObject = { type: 'string', examples: ['a'] };
    open(schema);

    edit('"b"');

    expect(schema).toEqual({ type: 'string', example: 'b' });
  });

  it('saves an added example and the removal of the last one', () => {
    const schema: SchemaObject = { type: 'string' };
    open(schema);

    component.generateAndAddExample();
    expect(schema.examples).toEqual(['string_example']);

    component.deleteExample();
    expect(schema).toEqual({ type: 'string' });
    expect(changed).toHaveBeenCalledTimes(2);
  });
});
