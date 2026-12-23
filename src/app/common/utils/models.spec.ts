import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';
import { ApiDataService } from '../../services/api-data.service';
import { DrawerMenuComponent } from '../components/drawer-menu/drawer-menu.component';
import { ResponsesComponent } from '../paths/responses/responses.component';
import { ReferenceComponent } from '../reference/reference.component';
import { SchemasComponent } from '../schemas/schemas.component';

const spec2 = (): ExtendedSwaggerSpec => ({
  swagger: '2.0',
  info: { title: 't', version: '1' },
  paths: {},
  definitions: { Pet: { type: 'object' } },
});

describe('models of a Swagger 2.0 document', () => {
  let apiData: ApiDataService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: TranslateService, useValue: { instant: (k: string) => k } },
        { provide: Router, useValue: {} },
        { provide: MessageService, useValue: { add: () => undefined } },
        { provide: ConfirmationService, useValue: {} },
        { provide: ActivatedRoute, useValue: {} },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', spec2());
    apiData.setSelectedSwaggerSpec('Shop');
  });

  afterEach(() => localStorage.clear());

  const stored = () => apiData.getSwaggerSpecByKey('Shop')!;
  const drawer = () =>
    TestBed.runInInjectionContext(() => new DrawerMenuComponent());

  it('lists the definitions', () => {
    expect(drawer().getModels(spec2())).toEqual([{ name: 'Pet' }]);
  });

  it('adds a model to the definitions', () => {
    const component = drawer();
    component.newModelName = 'Order';

    component.saveNewModel();

    expect(Object.keys(stored().definitions!)).toEqual(['Pet', 'Order']);
    expect(stored().components).toBeUndefined();
  });

  it('saves an edited model into the definitions', () => {
    const component = TestBed.runInInjectionContext(
      () => new SchemasComponent(TestBed.inject(ActivatedRoute), apiData),
    );
    component.selectedSchemaName = 'Pet';
    const edited: SchemaObject = { type: 'string' };

    component.onSchemaUpdated(edited);
    component.selectedSchema = { ...edited, description: 'd' };
    component.updateSwaggerSpec();

    expect(stored().definitions!['Pet']).toEqual({
      type: 'string',
      description: 'd',
    });
    expect(stored().components).toBeUndefined();
  });
});

describe('response body section', () => {
  const render = (specVersion: '2.0' | '3.0.0') => {
    TestBed.configureTestingModule({
      imports: [ResponsesComponent, TranslateModule.forRoot()],
      providers: [provideNoopAnimations(), MessageService, ConfirmationService],
    });
    const fixture = TestBed.createComponent(ResponsesComponent);
    fixture.componentInstance.specVersion = specVersion;
    fixture.componentInstance.responses = {
      '200': {
        description: 'ok',
        content: { 'application/json': { schema: { type: 'string' } } },
      },
    };
    fixture.detectChanges();
    return fixture;
  };
  const body = (element: HTMLElement) =>
    element.querySelector<HTMLElement>('.my-5.py-2')!;

  it('is hidden for Swagger 2.0', () => {
    expect(body(render('2.0').nativeElement).hidden).toBeTrue();
  });

  it('is shown for OpenAPI 3, with its button row', () => {
    const fixture = render('3.0.0');

    expect(body(fixture.nativeElement).hidden).toBeFalse();
    expect(fixture.componentInstance.buttonContainer).toBeDefined();
  });
});

describe('overview sections', () => {
  const render = (spec: ExtendedSwaggerSpec): string => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ReferenceComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: { paramMap: of(new Map()) } },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', spec);
    apiData.setSelectedSwaggerSpec('Shop');
    const fixture = TestBed.createComponent(ReferenceComponent);
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  };

  afterEach(() => localStorage.clear());

  const sections = [
    'REFERENCE.SUMMARY',
    'REFERENCE.SERVERS',
    'REFERENCE.SECURITY_SCHEMES',
    'REFERENCE.GLOBAL_SECURITY',
  ];

  it('offers no 3.x-only section for Swagger 2.0', () => {
    const text = render(spec2());

    sections.forEach((section) => expect(text).not.toContain(section));
    expect(text).toContain('REFERENCE.CONTACT');
  });

  it('keeps them for OpenAPI 3', () => {
    const text = render({ openapi: '3.0.0', paths: {} });

    sections.forEach((section) => expect(text).toContain(section));
  });
});
