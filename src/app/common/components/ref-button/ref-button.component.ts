import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { SchemaRow } from '../../../models/swagger.types';

@Component({
  selector: 'app-ref-button',
  imports: [CommonModule, ButtonModule],
  templateUrl: './ref-button.component.html',
  styleUrl: './ref-button.component.css',
})
export class RefButtonComponent {
  @Input() rowData!: SchemaRow;
  @Input() col!: { field: string };

  @Output() goRefSchemeClick = new EventEmitter<string>();

  goRefScheme(_event: Event) {
    this.goRefSchemeClick.emit(this.rowData.refModel);
  }
}
