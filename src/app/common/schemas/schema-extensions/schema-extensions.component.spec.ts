import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaExtensionsComponent } from './schema-extensions.component';

describe('SchemaExtensionsComponent', () => {
  let fixture: ComponentFixture<SchemaExtensionsComponent>;
  let component: SchemaExtensionsComponent;
  let emitted: jasmine.Spy;
  let alpha: Record<string, unknown>;
  let beta: Record<string, unknown>;

  const show = (schema: object) => {
    fixture.componentRef.setInput('selectedSchema', schema);
    fixture.detectChanges();
  };
  const form = () => [
    component.selectedExtensionName,
    component.extensionsControl.value,
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SchemaExtensionsComponent, TranslateModule.forRoot()],
    });
    fixture = TestBed.createComponent(SchemaExtensionsComponent);
    component = fixture.componentInstance;
    emitted = jasmine.createSpy('emitted');
    component.extensionChanged.subscribe(emitted);
    alpha = { 'x-alpha': 'from-alpha' };
    beta = { 'x-beta': { on: true } };
    show(alpha);
  });

  it('shows the next model and never writes the previous one into it', () => {
    show(beta);
    component.saveCurrentExtension();

    expect(form()).toEqual(['beta', '{\n  "on": true\n}']);
    expect(beta).toEqual({ 'x-beta': { on: true } });
    expect(emitted).not.toHaveBeenCalled();
  });

  it('writes nothing for a model without extensions', () => {
    const empty = {};
    show(empty);
    component.saveCurrentExtension();

    expect(form()).toEqual(['', '']);
    expect(empty).toEqual({});
    expect(emitted).not.toHaveBeenCalled();
  });

  it('saves an edit and keeps that extension selected', () => {
    alpha['x-other'] = 'o';
    show({ ...alpha });
    component.activeItem = component.extensions[1];
    component.onExtensionSelectFromList();
    component.extensionsControl.setValue('changed');
    component.saveCurrentExtension();

    expect(form()).toEqual(['other', 'changed']);
    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('selects the extension that was just added', () => {
    component.generateAndAddExtension();

    expect(component.selectedExtensionName).toMatch(/^custom-extension-/);
    expect(component.extensionsControl.value).toBe('Example');
    expect(component.currentIndex).toBe(1);
  });

  it('empties the fields when the last extension is deleted', () => {
    component.deleteExtension();

    expect(alpha).toEqual({});
    expect(form()).toEqual(['', '']);
    expect(emitted).toHaveBeenCalledTimes(1);
  });
});
