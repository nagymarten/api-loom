import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaExtensionsComponent } from './schema-extensions.component';

describe('SchemaExtensionsComponent values', () => {
  let fixture: ComponentFixture<SchemaExtensionsComponent>;
  let component: SchemaExtensionsComponent;
  let emitted: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SchemaExtensionsComponent, TranslateModule.forRoot()],
    });
    fixture = TestBed.createComponent(SchemaExtensionsComponent);
    component = fixture.componentInstance;
    emitted = jasmine.createSpy('emitted');
    component.extensionChanged.subscribe(emitted);
  });

  const edit = (before: unknown, text: string) => {
    const schema = { 'x-a': before };
    fixture.componentRef.setInput('selectedSchema', schema);
    fixture.detectChanges();
    component.extensionsControl.setValue(text);
    component.saveCurrentExtension();
    return schema['x-a'];
  };

  const cases: [unknown, string, unknown][] = [
    [{ on: true }, '{"on": false}', { on: false }],
    [{ id: 'a' }, '{"id": "b"}', { id: 'b' }],
    [[1], '[1, 2]', [1, 2]],
    [5, '6', 6],
    [1.5, '2.0', 2],
    [true, 'false', false],
    [null, '1', 1],
    [5, 'five', 'five'],
    ['Example', '{"a": 1}', { a: 1 }],
    ['Example', 'true', true],
    ['Example', '"5"', '5'],
    ['Example', '2.0', '2.0'],
    ['Example', '12345678901234567890', '12345678901234567890'],
    ['1.0', '1.1', '1.1'],
    ['{"on": true}', '{"on": false}', { on: false }],
    ['text', ' more text ', 'more text'],
    ['text', '{name}', '{name}'],
    ['text', '', ''],
  ];
  cases.forEach(([before, text, after]) => {
    it(`stores ${JSON.stringify(after)} for "${text}" over ${JSON.stringify(before)}`, () => {
      expect(edit(before, text)).toEqual(after);
      expect(emitted).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps an object, and the text, when the text is broken JSON', () => {
    expect(edit({ on: true }, '{"on": ')).toEqual({ on: true });
    expect(component.extensionsControl.value).toBe('{"on": ');
    expect(emitted).not.toHaveBeenCalled();
  });
});
