import { JsonPipe, NgIf } from '@angular/common';
import { Component, inject, Input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { MessageModule } from 'primeng/message';
import { ApiDataService } from '../../../services/api-data.service';
import { resolveRef } from '../../utils/resolve-ref';

@Component({
  selector: 'app-ref-preview',
  imports: [NgIf, JsonPipe, TranslateModule, MessageModule],
  template: `
    <p-message
      severity="info"
      icon="pi pi-link"
      [text]="'PATHS.MESSAGES.IS_REFERENCE' | translate: { ref }"
    />
    <pre
      *ngIf="target"
      class="mt-3 p-3 text-xs overflow-auto max-h-[400px] border border-surface rounded"
      >{{ target | json }}</pre>
  `,
})
export class RefPreviewComponent {
  @Input({ required: true }) ref!: string;

  private apiDataService = inject(ApiDataService);

  get target(): unknown {
    return resolveRef(
      this.apiDataService.getSelectedSwaggerSpecValue(),
      this.ref,
    );
  }
}
