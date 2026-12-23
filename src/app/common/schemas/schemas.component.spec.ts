import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ApiDataService } from '../../services/api-data.service';
import { SchemasComponent } from './schemas.component';

describe('SchemasComponent', () => {
  const render = (params: Record<string, string>) => {
    TestBed.configureTestingModule({
      imports: [SchemasComponent, TranslateModule.forRoot()],
      providers: [
        { provide: ActivatedRoute, useValue: { params: of(params) } },
        { provide: Router, useValue: {} },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      paths: {},
      components: { schemas: { User: { type: 'object' } } },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    const fixture = TestBed.createComponent(SchemasComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('shows nothing to edit while no model is selected', () => {
    const page = render({});

    expect(page.querySelector('app-schema-tabs')).toBeNull();
  });

  it('shows the selected model', () => {
    const page = render({ schema: 'User' });

    expect(page.querySelector('app-schema-tabs')).not.toBeNull();
  });

  const describeModel = (page: HTMLElement, text: string) => {
    const input = page.querySelectorAll('input')[1];
    input.value = text;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    const spec = TestBed.inject(ApiDataService).getSwaggerSpecByKey('Shop')!;
    return spec.components!.schemas!['User'];
  };

  it('adds no description when the empty field is left', () => {
    const page = render({ schema: 'User' });

    expect('description' in describeModel(page, '')).toBeFalse();
  });

  it('stores a description, and removes one that is cleared', () => {
    const page = render({ schema: 'User' });

    expect(describeModel(page, 'A user').description).toBe('A user');
    expect('description' in describeModel(page, '')).toBeFalse();
  });
});
