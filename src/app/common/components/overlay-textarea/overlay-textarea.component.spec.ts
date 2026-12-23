import { TestBed } from '@angular/core/testing';
import { Popover } from 'primeng/popover';
import { SchemaObject } from '../../../models/swagger.types';
import { OverlayTextareaComponent } from './overlay-textarea.component';

describe('OverlayTextareaComponent', () => {
  let component: OverlayTextareaComponent;
  let updated: jasmine.Spy;

  beforeEach(() => {
    component = TestBed.runInInjectionContext(
      () => new OverlayTextareaComponent(),
    );
    component.opTextarea = { toggle: () => undefined } as unknown as Popover;
    updated = jasmine.createSpy('updated');
    component.schemaUpdated.subscribe(updated);
  });

  const close = (property: SchemaObject, text?: string) => {
    component.toggleOverlay({} as Event, property);
    if (text !== undefined) component.text = text;
    component.onOverlayHide();
    return property;
  };

  it('changes nothing when it is closed without typing', () => {
    expect(close({ type: 'string' })).toEqual({ type: 'string' });
    expect(close({ description: 'a' })).toEqual({ description: 'a' });
    expect(updated).not.toHaveBeenCalled();
  });

  it('stores a new description and removes a cleared one', () => {
    expect(close({}, 'a')).toEqual({ description: 'a' });
    expect(close({ description: 'a' }, '')).toEqual({});
    expect(updated).toHaveBeenCalledTimes(2);
  });
});
