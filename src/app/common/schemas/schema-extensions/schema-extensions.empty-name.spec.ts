import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaExtensionsComponent } from './schema-extensions.component';

describe('SchemaExtensionsComponent clearing the name', () => {
  let fixture: ComponentFixture<SchemaExtensionsComponent>;
  let component: SchemaExtensionsComponent;
  let emitted: jasmine.Spy;
  let schema: Record<string, unknown>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SchemaExtensionsComponent, TranslateModule.forRoot()],
    });
    fixture = TestBed.createComponent(SchemaExtensionsComponent);
    component = fixture.componentInstance;
    emitted = jasmine.createSpy('emitted');
    component.extensionChanged.subscribe(emitted);
    schema = { 'x-a': 'A', 'x-b': 'B' };
    fixture.componentRef.setInput('selectedSchema', schema);
    fixture.detectChanges();
  });

  const rename = (name: string) => {
    component.selectedExtensionName = name;
    component.saveCurrentExtension();
  };

  ['', '  ', 'x-'].forEach((name) => {
    it(`restores the name for "${name}"`, () => {
      rename(name);

      expect(schema).toEqual({ 'x-a': 'A', 'x-b': 'B' });
      expect(component.selectedExtensionName).toBe('a');
      expect(emitted).not.toHaveBeenCalled();
    });
  });

  it('still saves a changed value', () => {
    component.extensionsControl.setValue('changed');
    rename('');

    expect(schema).toEqual({ 'x-a': 'changed', 'x-b': 'B' });
  });
});
