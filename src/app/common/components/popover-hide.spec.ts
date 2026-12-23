import { NgZone, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Popover } from 'primeng/popover';
import { of } from 'rxjs';
import { ReferenceComponent } from '../reference/reference.component';
import { OverlayTextareaComponent } from './overlay-textarea/overlay-textarea.component';
import { SchemeTypeOverlayPanelComponent } from './scheme-type-overlay-panel/scheme-type-overlay-panel.component';

describe('Closing a popover', () => {
  const create = <T>(type: Type<T>) => {
    TestBed.configureTestingModule({
      imports: [type, TranslateModule.forRoot()],
      providers: [{ provide: ActivatedRoute, useValue: { params: of({}) } }],
    });
    return TestBed.createComponent(type);
  };

  const close = (popover: Popover) =>
    new Promise<void>((resolve) => {
      popover.onHide.subscribe(() => resolve());
      popover.onShow.subscribe(() => setTimeout(() => popover.hide(), 50));
      popover.show(new MouseEvent('click'), document.body);
    });

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('reports a described property inside the zone', async () => {
    const fixture = create(OverlayTextareaComponent);
    fixture.autoDetectChanges();
    const inZone: boolean[] = [];
    fixture.componentInstance.selectedColumn = {};
    fixture.componentInstance.text = 'New';
    fixture.componentInstance.schemaUpdated.subscribe(() =>
      inZone.push(NgZone.isInAngularZone()),
    );

    await close(fixture.componentInstance.opTextarea);

    expect(inZone).toEqual([true]);
  });

  it('reports a changed type inside the zone', async () => {
    const fixture = create(SchemeTypeOverlayPanelComponent);
    fixture.componentInstance.apiSchemas = [];
    fixture.componentInstance.selectedSchema = {};
    fixture.autoDetectChanges();
    const inZone: boolean[] = [];
    fixture.componentInstance.schemaUpdated.subscribe(() =>
      inZone.push(NgZone.isInAngularZone()),
    );

    await close(fixture.componentInstance.op);

    expect(inZone).toEqual([true]);
  });

  it('saves the overview inside the zone', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
    const component = TestBed.runInInjectionContext(
      () => new ReferenceComponent(),
    );
    const inZone: boolean[] = [];
    spyOn(component, 'onReferenceChange').and.callFake(() => {
      inZone.push(NgZone.isInAngularZone());
    });

    component.onPopoverHide();

    expect(inZone).toEqual([true]);
  });
});
