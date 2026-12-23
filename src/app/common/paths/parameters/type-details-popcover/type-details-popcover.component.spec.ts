import { TestBed } from '@angular/core/testing';
import { Popover } from 'primeng/popover';
import { ParameterObject } from '../../../../models/swagger.types';
import { TypeDetailsPopcoverComponent } from './type-details-popcover.component';

describe('TypeDetailsPopcoverComponent', () => {
  const open = (param: object, specVersion = '3.0.0') => {
    const component = TestBed.runInInjectionContext(
      () => new TypeDetailsPopcoverComponent(),
    );
    component.op = { toggle: () => undefined } as unknown as Popover;
    component.param = param as ParameterObject;
    component.specVersion = specVersion;
    component.ngOnInit();
    component.openPopover({} as Event);
    return component;
  };

  it('keeps every edit when it is opened again', () => {
    const param = { name: 'q', in: 'query', schema: { type: 'integer' } };
    const component = open(param);
    const closed = jasmine.createSpy('closed');
    component.paramUpdateOnClose.subscribe(closed);

    for (const text of ['7', '9']) {
      component.openPopover({} as Event);
      component.defaultValue = text;
      component.onDefaultChange();
      component.onHide();
    }

    expect(component.param.schema).toEqual({ type: 'integer', default: 9 });
    expect(closed).toHaveBeenCalledTimes(2);
  });

  it('reads and writes the fields of the parameter there', () => {
    const param = {
      name: 'q',
      in: 'query',
      explode: false,
      schema: { type: 'array', style: 'form' },
    };
    const component = open(param);
    expect(component.explode).toBeFalse();
    expect(component.style).toBe('form');

    component.explode = true;
    component.onExplodeToggle();
    component.style = 'simple';
    component.onStyleChange();
    component.deprecated = true;
    component.onDeprecatedToggle();

    expect(param as object).toEqual({
      name: 'q',
      in: 'query',
      explode: true,
      style: 'simple',
      deprecated: true,
      schema: { type: 'array' },
    });
  });

  it('shows the default of explode for the place of the parameter', () => {
    const schema = { type: 'array' };

    expect(open({ in: 'query', schema }).explode).toBeTrue();
    expect(open({ in: 'header', schema }).explode).toBeFalse();
    expect(open({ in: 'query', style: 'simple', schema }).explode).toBeFalse();
  });

  it('shows the stored format and removes it on none', () => {
    const schema = { type: 'integer', format: 'int32' };
    const component = open({ schema });
    expect(component.format.value).toBe('int32');
    expect(open({ schema: { type: 'string', format: 'uri' } }).format).toEqual({
      label: 'uri',
      value: 'uri',
    });

    component.format = { label: 'none', value: 'none' };
    component.onFormatChange();

    expect(schema as object).toEqual({ type: 'integer' });
  });

  it('stores values in the type of the parameter', () => {
    const schema = { type: 'boolean' };
    const component = open({ schema });
    component.defaultValue = 'false';
    component.onDefaultChange();
    expect(schema as object).toEqual({ type: 'boolean', default: false });

    const v2 = { in: 'query', type: 'integer', enum: [1] };
    const old = open(v2, '2.0');
    old.newEnum = '2';
    old.addEnum();
    old.removeEnum(0);
    expect(v2.enum).toEqual([2]);
  });

  it('writes an exclusive limit in the form of the version', () => {
    const edit = (specVersion: string) => {
      const schema = { type: 'integer', minimum: 5 };
      const component = open({ schema }, specVersion);
      component.exclusiveMinimum = true;
      component.onExclusiveMinimumToggle();
      return schema as object;
    };

    expect(edit('3.0.3')).toEqual({
      type: 'integer',
      minimum: 5,
      exclusiveMinimum: true,
    });
    expect(edit('3.1.0')).toEqual({ type: 'integer', exclusiveMinimum: 5 });
  });
});
