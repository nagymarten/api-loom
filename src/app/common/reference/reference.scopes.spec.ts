import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent OAuth scopes', () => {
  let component: ReferenceComponent;

  const open = (scopes?: Record<string, string>) => {
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
      components: {
        securitySchemes: {
          o: {
            type: 'oauth2',
            flows: { clientCredentials: { tokenUrl: '', scopes } },
          },
        },
      },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    component = TestBed.runInInjectionContext(() => new ReferenceComponent());
    component.fetchReference();
  };
  const scopes = () =>
    component.securitySchemes['o'].flows!['clientCredentials']!.scopes;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    });
  });

  afterEach(() => localStorage.clear());

  it('adds a new scope after one was deleted and keeps the others', () => {
    open({ scope_1: 'one', scope_2: 'two' });

    component.removeScope('o', 'clientCredentials', 'scope_1');
    component.addScopeToFlow('o', 'clientCredentials');

    expect(scopes()).toEqual({ scope_2: 'two', scope_3: '' });
  });

  it('shows the name of the scope it adds', () => {
    open({ scope_1: 'one' });

    component.addScopeToFlow('o', 'clientCredentials');

    expect(component.editableScopes['o']['clientCredentials']['scope_2']).toBe(
      'scope_2',
    );
  });

  it('adds the first scope of a flow without scopes', () => {
    open();

    component.addScopeToFlow('o', 'clientCredentials');

    expect(scopes()).toEqual({ scope_1: '' });
  });
});
