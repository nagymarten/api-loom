import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import Keycloak from 'keycloak-js';
import { ConfirmationService, MessageService } from 'primeng/api';
import { routes } from '../../app.routes';
import { ApiDataService } from '../../services/api-data.service';
import { DrawerMenuComponent } from '../components/drawer-menu/drawer-menu.component';
import { ReferenceComponent } from './reference.component';

@Component({ template: '<router-outlet />', imports: [RouterOutlet] })
class ShellComponent {}

@Component({ template: '' })
class HomeComponent {}

describe('ReferenceComponent opened by its address', () => {
  let apiData: ApiDataService;
  let router: Router;
  let menu: DrawerMenuComponent;
  let go: (url: string) => Promise<ReferenceComponent>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ShellComponent, TranslateModule.forRoot()],
      providers: [
        provideRouter(
          routes
            .filter(({ path }) => path === 'reference/:reference')
            .concat({
              path: '',
              component: HomeComponent,
            }),
        ),
        { provide: Keycloak, useValue: {} },
        MessageService,
        ConfirmationService,
      ],
    });
    apiData = TestBed.inject(ApiDataService);
    router = TestBed.inject(Router);
    for (const title of ['A', 'B (2)']) {
      apiData.storeSwaggerSpec(title, {
        openapi: '3.0.0',
        info: { title, version: '1' },
        paths: { [`/${title}`]: {} },
      });
    }
    menu = TestBed.runInInjectionContext(() => new DrawerMenuComponent());
    menu.syncSelectedStateFromRoute();
    const fixture = TestBed.createComponent(ShellComponent);
    go = async (url) => {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      return fixture.debugElement.query(
        ({ componentInstance }) =>
          componentInstance instanceof ReferenceComponent,
      )?.componentInstance;
    };
  });

  afterEach(() => localStorage.clear());

  it('shows and edits the document that the address names', async () => {
    await go('/reference/A');
    await go('/reference/B%20%282%29');
    const page = await go('/reference/A');

    expect(page.title).toBe('A');
    expect(menu.selectedSwaggerKey).toBe('A');
    page.title = 'edited';
    page.onReferenceChange(null);
    expect(apiData.getSwaggerSpecByKey('A')!.info!.title).toBe('edited');
    expect(apiData.getSwaggerSpecByKey('B (2)')!.info!.title).toBe('B (2)');
  });

  it('opens the document again after a visit to the home page', async () => {
    await go('/reference/B%20%282%29');
    await go('/');
    const page = await go('/reference/B%20%282%29');

    expect(page.title).toBe('B (2)');
    expect(menu.selectedSwaggerKey).toBe('B (2)');
    expect(Object.keys(menu.paths)).toEqual(['/B (2)']);
  });

  it('keeps the open document when the address names none', async () => {
    await go('/reference/A');
    const page = await go('/reference/gone');

    expect(page.title).toBe('A');
    expect(Object.keys(apiData.getAllSwaggerSpecs())).toEqual(['A', 'B (2)']);
  });
});
