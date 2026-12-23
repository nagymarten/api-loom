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
