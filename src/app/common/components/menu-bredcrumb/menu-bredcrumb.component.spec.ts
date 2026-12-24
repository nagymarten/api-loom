import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { routes } from '../../../app.routes';
import { MenuBreadcrumbComponent } from './menu-bredcrumb.component';

@Component({ template: '' })
class BlankComponent {}

describe('MenuBreadcrumbComponent', () => {
  let component: MenuBreadcrumbComponent;

  const crumbs = async (...commands: string[]) => {
    await TestBed.inject(Router).navigate(commands);
    return component.breadcrumbModel.map((item) => item.label);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          routes.map(({ path, data }) => ({
            path,
            data,
            component: BlankComponent,
          })),
        ),
      ],
    });
    component = TestBed.runInInjectionContext(
      () =>
        new MenuBreadcrumbComponent(
          TestBed.inject(Router),
          TestBed.inject(ActivatedRoute),
        ),
    );
    component.ngOnInit();
  });

  it('shows a model name as written', async () => {
    expect(await crumbs('/schemas', 'ns:User')).toEqual(['Models', 'ns:User']);
    expect(await crumbs('/schemas', 'userId')).toEqual(['Models', 'userId']);
  });

  it('shows a document title as written', async () => {
    expect(await crumbs('/reference', 'PetStore: v2 / beta')).toEqual([
      'References',
      'PetStore: v2 / beta',
    ]);
  });

  it('shows a path as written and the method in upper case', async () => {
    expect(await crumbs('/path', '/users/{userId}:activate', 'post')).toEqual([
      'Path',
      '/users/{userId}:activate',
      'POST',
    ]);
  });

  it('keeps the labels of pages without a name', async () => {
    expect(await crumbs('/schemas')).toEqual(['Schemas']);
    expect(await crumbs('/')).toEqual([]);
  });
});
