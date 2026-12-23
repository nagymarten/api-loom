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
