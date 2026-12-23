import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaExtensionsComponent } from './schema-extensions.component';

describe('SchemaExtensionsComponent renaming to a taken name', () => {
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

  ['b', 'x-b'].forEach((name) => {
    it(`keeps both extensions for "${name}"`, () => {
      rename(name);

      expect(schema).toEqual({ 'x-a': 'A', 'x-b': 'B' });
      expect(component.selectedExtensionName).toBe('a');
      expect(emitted).not.toHaveBeenCalled();
    });
  });

  it('renames to a free name', () => {
    rename('c');

    expect(schema).toEqual({ 'x-c': 'A', 'x-b': 'B' });
    expect(emitted).toHaveBeenCalledTimes(1);
  });
});
