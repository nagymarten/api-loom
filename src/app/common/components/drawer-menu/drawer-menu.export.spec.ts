import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DrawerMenuComponent } from './drawer-menu.component';
import { ApiDataService } from '../../../services/api-data.service';
import { ExtendedSwaggerSpec } from '../../../models/swagger.types';

interface Downloads {
  downloadFile: (content: string, fileName: string, fileType: string) => void;
}

const doc = (title: string): ExtendedSwaggerSpec => ({
  openapi: '3.1.0',
  info: { title, version: '1' },
  paths: {},
});

describe('DrawerMenuComponent export', () => {
  let component: DrawerMenuComponent;
  let apiData: ApiDataService;
  let download: jasmine.Spy<Downloads['downloadFile']>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Keycloak, useValue: {} },
        { provide: TranslateService, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: MessageService, useValue: {} },
        { provide: ConfirmationService, useValue: {} },
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('A', doc('A'));
    apiData.storeSwaggerSpec('B', doc('B'));
    apiData.setSelectedSwaggerSpec('A');
    component = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    component.selectedSwaggerKey = 'A';
    download = spyOn(component as unknown as Downloads, 'downloadFile');
  });

  afterEach(() => localStorage.clear());

  it('writes the clicked document, not the selected one', () => {
    component.exportReference('B');

    component.exportFile();

    expect(download).toHaveBeenCalledOnceWith(
      JSON.stringify(doc('B'), null, 2),
      'B.json',
      'application/json',
    );
    expect(component.isExportDialogVisible).toBeFalse();
  });

  it('leaves the editor row ids out of the file', () => {
    const spec = doc('A');
    spec.components = { schemas: { Pet: { 'x-myappika': { id: '1' } } } };
    apiData.updateSwaggerSpec(spec);

    component.exportReference('A');
    component.exportFile();

    expect(download.calls.mostRecent().args[0]).not.toContain('x-myappika');
  });

  it('does not download again when the selection changes', () => {
    component.exportReference('A');
    component.exportFile();

    apiData.setSelectedSwaggerSpec('B');
    apiData.updateSwaggerSpec(doc('B'));

    expect(download).toHaveBeenCalledTimes(1);
  });
});
