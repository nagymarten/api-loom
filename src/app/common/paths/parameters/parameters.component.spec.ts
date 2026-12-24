import { TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { ParameterObject } from '../../../models/swagger.types';
import { ParametersComponent } from './parameters.component';

describe('ParametersComponent edits', () => {
  const ref = { $ref: '#/components/parameters/Page' } as ParameterObject;
  const body: ParameterObject = { name: 'pet', in: 'body' };
  const query: ParameterObject = { name: 'limit', in: 'query' };
  const header: ParameterObject = { name: 'X-Trace', in: 'header' };

  let component: ParametersComponent;
  let emitted: ParameterObject[];

  const open = (specVersion: '2.0' | '3.0.0') => {
    component = new ParametersComponent();
    component.specVersion = specVersion;
    component.parameters = [ref, query, body, header];
    component.ngOnInit();
    component.parametersChange.subscribe((list) => (emitted = list));
  };

  for (const version of ['2.0', '3.0.0'] as const) {
    it(`keeps the parameters it does not list, in place (${version})`, () => {
      open(version);

      component.requiredToggle(component.headerParams[0]);

      expect(emitted).toEqual([ref, query, body, header]);
    });
  }

  it('drops only the removed parameter and appends a new one', () => {
    open('3.0.0');

    component.addParameter('cookie');
    component.remove(component.queryParams[0]);

    expect(emitted).toEqual([
      ref,
      body,
      header,
      jasmine.objectContaining({ in: 'cookie' }),
    ]);
  });
});

describe('ParametersComponent descriptions', () => {
  it('keep their line breaks when they are edited', async () => {
    TestBed.configureTestingModule({
      imports: [ParametersComponent, TranslateModule.forRoot()],
    });
    const fixture = TestBed.createComponent(ParametersComponent);
    const component = fixture.componentInstance;
    component.specVersion = '3.0.0';
    component.parameters = ['header', 'query', 'cookie'].map((place) => ({
      name: 'a',
      in: place,
      description: 'one\n- two',
    }));
    let emitted: ParameterObject[] = [];
    component.parametersChange.subscribe((list) => (emitted = list));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));

    const fields: HTMLTextAreaElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('textarea.description'),
    );
    for (const field of fields) {
      field.value += '!';
      field.dispatchEvent(new Event('input'));
    }
    component.emitParametersUpdate();

    expect(fields.length).toBe(3);
    expect(emitted.map(({ description }) => description)).toEqual(
      Array(3).fill('one\n- two!'),
    );
  });
});
