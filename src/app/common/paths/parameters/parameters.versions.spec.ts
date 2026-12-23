import { TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { ParameterObject } from '../../../models/swagger.types';
import { ParametersComponent } from './parameters.component';

describe('ParametersComponent type fields', () => {
  const content = { 'application/json': { schema: { type: 'object' } } };
  const schema = { type: 'string' };

  const typeFields = (version: string, parameters: object[]): number => {
    TestBed.configureTestingModule({
      imports: [ParametersComponent, TranslateModule.forRoot()],
    });
    const fixture = TestBed.createComponent(ParametersComponent);
    fixture.componentInstance.specVersion = version as '3.0.0';
    fixture.componentInstance.parameters = parameters as ParameterObject[];
    fixture.detectChanges();
    return fixture.nativeElement.querySelectorAll('p-select').length;
  };

  for (const version of ['3.0.0', '3.0.3', '3.1.1']) {
    it(`are there in ${version}`, () => {
      expect(
        typeFields(version, [
          { name: 'a', in: 'header', schema },
          { name: 'b', in: 'query', schema },
          { name: 'c', in: 'cookie', schema },
        ]),
      ).toBe(3);
    });
  }

  it('are left out for a parameter without a schema', () => {
    expect(
      typeFields('3.1.0', [
        { name: 'a', in: 'header', content },
        { name: 'b', in: 'query', content },
        { name: 'c', in: 'cookie', content },
        { name: 'd', in: 'query', schema },
      ]),
    ).toBe(1);
  });
});
