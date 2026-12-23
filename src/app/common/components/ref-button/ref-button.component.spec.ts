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
      type: 'Pet',
    });
    fixture.componentRef.setInput('col', { field: 'name' });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit the referenced type on click', () => {
    const emitted: string[] = [];
    component.goRefSchemeClick.subscribe((type) => emitted.push(type));

    fixture.nativeElement.querySelector('button').click();

    expect(emitted).toEqual(['Pet']);
  });
});
