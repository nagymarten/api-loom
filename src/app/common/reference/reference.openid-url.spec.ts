import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ApiDataService } from '../../services/api-data.service';
import { ReferenceComponent } from './reference.component';

describe('ReferenceComponent OpenID Connect URL', () => {
  afterEach(() => localStorage.clear());

  it('is saved when the field is left', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ReferenceComponent, TranslateModule.forRoot()],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(new Map()) },
        },
      ],
    });
    const apiData = TestBed.inject(ApiDataService);
    apiData.storeSwaggerSpec('Shop', {
      openapi: '3.0.0',
      info: { title: 't', version: '1' },
      paths: {},
      components: {
        securitySchemes: {
          key: { type: 'openIdConnect', openIdConnectUrl: 'https://old' },
        },
      },
    });
    apiData.setSelectedSwaggerSpec('Shop');
    const fixture = TestBed.createComponent(ReferenceComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const input = Array.from(page.querySelectorAll('input')).find(
      (field) => field.value === 'https://old',
    )!;
    input.value = 'https://new';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));

    const scheme =
      apiData.getSwaggerSpecByKey('Shop')!.components!.securitySchemes!['key'];
    expect(scheme.openIdConnectUrl).toBe('https://new');
  });
});
