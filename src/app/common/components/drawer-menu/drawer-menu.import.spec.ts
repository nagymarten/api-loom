import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DrawerMenuComponent } from './drawer-menu.component';
import { ApiDataService } from '../../../services/api-data.service';

const json = (title: string) =>
  JSON.stringify({
    openapi: '3.0.0',
    info: { title, version: '1' },
    paths: {},
  });

describe('DrawerMenuComponent import', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;
  let toast: jasmine.Spy;
  let done: () => void;

  beforeEach(() => {
    localStorage.clear();
    toast = jasmine.createSpy('add').and.callFake(() => done());
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: TranslateService, useValue: { instant: (k: string) => k } },
        { provide: Router, useValue: {} },
        { provide: MessageService, useValue: { add: toast } },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    spyOn(component, 'initializeComponentState').and.callFake(() => done());
  });

  afterEach(() => localStorage.clear());

  const upload = (name: string, content: string, fileType?: string) =>
    new Promise<void>((resolve) => {
      done = resolve;
      const target = { files: [new File([content], name)], value: '' };
      component.handleFileUpload({ target } as unknown as Event, fileType);
    });

  const stored = () => apiData.getAllSwaggerSpecs();

  it('keeps the first document when the same file name is imported', async () => {
    await upload('shop.json', json('first'));
    await upload('shop.json', json('second'));
    await upload('shop.json', json('third'));

    expect(Object.keys(stored())).toEqual(['shop', 'shop (2)', 'shop (3)']);
    expect(stored()['shop'].info!.title).toBe('first');
    expect(stored()['shop (2)'].info!.title).toBe('second');
  });

  it('keeps unquoted YAML versions as written, and other numbers as numbers', async () => {
    const file = (version: string) =>
      [
        'swagger: 2.0',
        `info: { title: t, version: ${version} }`,
        'paths: {}',
        'x-limit: 0.50',
      ].join('\n');
    await upload('plain.yaml', file('1.10'));
    await upload('tagged.yaml', file('!!float 1.5'));

    const { swagger, info } = stored()['plain'];
    expect([swagger, info!.version]).toEqual(['2.0', '1.10']);
    expect(JSON.stringify(stored()['plain'])).toContain('"x-limit":0.5');
    expect(stored()['tagged'].info!.version).toBe('1.5');
  });

  it('keeps YAML dates as written and still merges keys', async () => {
    await upload(
      'dated.yaml',
      [
        'openapi: 3.0.0',
        'info: { title: t, version: 2024-01-01 }',
        'x-base: &base { description: shared }',
        'x-merged: { <<: *base }',
        'paths: {}',
      ].join('\n'),
    );

    expect(stored()['dated'].info!.version).toBe('2024-01-01');
    expect(JSON.stringify(stored()['dated'])).toContain(
      '"x-merged":{"description":"shared"}',
    );
  });

  it('accepts a 3.1 document with webhooks and no paths', async () => {
    await upload(
      'HOOKS.JSON',
      JSON.stringify({
        openapi: '3.1.0',
        info: { title: 't', version: '1' },
        webhooks: { ping: {} },
      }),
    );

    expect(stored()['HOOKS'].paths).toEqual({});
    expect(toast).not.toHaveBeenCalled();
  });

  for (const [label, name, content, fileType] of [
    ['broken JSON', 'a.json', '{', undefined],
    ['a file that is not a spec', 'a.json', '{}', undefined],
    ['the wrong file type', 'a.yaml', 'openapi: 3.0.0', 'json'],
  ]) {
    it(`reports ${label}`, async () => {
      spyOn(console, 'error');

      await upload(name!, content!, fileType);

      expect(toast).toHaveBeenCalledOnceWith(
        jasmine.objectContaining({
          severity: 'error',
          detail: `TOAST.IMPORT_FAILED: ${name}`,
        }),
      );
      expect(stored()).toEqual({});
    });
  }
});
