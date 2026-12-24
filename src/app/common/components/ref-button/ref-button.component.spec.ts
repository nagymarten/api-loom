import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RefButtonComponent } from './ref-button.component';

describe('RefButtonComponent', () => {
  let component: RefButtonComponent;
  let fixture: ComponentFixture<RefButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RefButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RefButtonComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('rowData', {
      showReferenceButton: true,
      type: 'object',
      refModel: 'Pet',
    });
    fixture.componentRef.setInput('col', { field: 'name' });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits the model of the reference on click, not the shown type', () => {
    const emitted: string[] = [];
    component.goRefSchemeClick.subscribe((type) => emitted.push(type));

    fixture.nativeElement.querySelector('button').click();

    expect(emitted).toEqual(['Pet']);
  });

  it('is left out for a reference to no model', () => {
    fixture.componentRef.setInput('rowData', {
      showReferenceButton: true,
      type: 'Pet',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
