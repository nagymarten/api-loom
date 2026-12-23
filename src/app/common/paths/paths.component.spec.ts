import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ApiDataService } from '../../services/api-data.service';
import { DrawerMenuComponent } from '../components/drawer-menu/drawer-menu.component';
import { PathsComponent } from './paths.component';

describe('operation texts', () => {
  let component: PathsComponent;
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
        { provide: MessageService, useValue: { add: () => undefined } },
        {
          provide: TranslateService,
          useValue: {
            setDefaultLang: () => undefined,
            use: () => undefined,
            instant: (key: string) => key,
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ path: '/a', method: 'get' })),
          },
        },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.1.0',
      paths: { '/a': { get: { summary: 'old', operationId: 'getA' } } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(
      () => new PathsComponent(new FormBuilder()),
    );
    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
    localStorage.clear();
  });

  const type = (
    field: 'summary' | 'operationId' | 'description',
    value: string,
  ) => {
    const target = { value };
    component.onPathFieldBlur({ target } as unknown as Event, field);
  };

  const stored = () => apiData.getSwaggerSpecByKey('Shop')!.paths['/a']['get'];

  it('stores each field, also without components', () => {
    type('summary', 'List');
    type('operationId', 'listA');
    type('description', 'All of them');

    expect(stored()).toEqual({
      summary: 'List',
      operationId: 'listA',
      description: 'All of them',
    });
  });

  it('keeps changes made after the page was opened', () => {
    component.handleParametersChange([{ name: 'a', in: 'query' }]);
    component.handleParametersChange([{ name: 'b', in: 'query' }]);

    type('description', 'd');

    expect(stored().parameters).toEqual([{ name: 'b', in: 'query' }]);
  });

  it('removes a cleared field', () => {
    type('operationId', '');

    expect(stored()).toEqual({ summary: 'old' });
  });

  it('stores the summary from Rename Endpoint and shows it on the page', () => {
    const drawer = TestBed.runInInjectionContext(
      () => new DrawerMenuComponent(),
    );

    drawer.renameEndpoint({ key: '/a' }, { method: 'get' }, 'Renamed');

    expect(stored().summary).toBe('Renamed');
    expect(component.summary).toBe('Renamed');
  });

  it('does not write back a response or parameter from before a change elsewhere', () => {
    const schema = (name: string) => ({
      schema: { $ref: `#/schemas/${name}` },
    });
    const change = (name: string) => {
      const spec = apiData.getSelectedSwaggerSpecValue()!;
      const operation = spec.paths['/a']['get'];
      operation.responses = { '200': { content: { json: schema(name) } } };
      operation.parameters = [{ name: 'p', in: 'query', ...schema(name) }];
      apiData.updateSwaggerSpec(spec);
    };
    change('Pet');
    change('Animal');

    component.handleResponsesChange({ ...component.responses });
    component.handleParametersChange([...component.parameters]);

    expect(JSON.stringify(stored()).match(/Pet|Animal/g)).toEqual([
      'Animal',
      'Animal',
    ]);
  });

  it('keeps the objects being edited when the save is its own', () => {
    component.handleParametersChange([{ name: 'a', in: 'query' }]);
    const { parameters, responses } = component;

    component.handleParametersChange(parameters);
    component.handleResponsesChange({ ...responses });
    type('summary', 'new');

    expect(component.parameters).toBe(parameters);
    expect(component.responses).toBe(responses);
  });
});
