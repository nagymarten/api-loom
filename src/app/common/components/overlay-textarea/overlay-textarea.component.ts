import {
  Component,
  EventEmitter,
  inject,
  Input,
  NgZone,
  Output,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EditorModule } from 'primeng/editor';
import { Popover, PopoverModule } from 'primeng/popover';
import { TextareaModule } from 'primeng/textarea';
import { FloatLabel } from 'primeng/floatlabel';
import { TranslateModule } from '@ngx-translate/core';
import { SchemaObject } from '../../../models/swagger.types';

@Component({
  selector: 'app-overlay-textarea',
  imports: [
    CommonModule,
    FormsModule,
    EditorModule,
    PopoverModule,
    TextareaModule,
    FloatLabel,
    TranslateModule,
  ],
  templateUrl: './overlay-textarea.component.html',
  styleUrl: './overlay-textarea.component.css',
})
export class OverlayTextareaComponent {
  @Input() selectedSchema!: SchemaObject;
  @Output() schemaUpdated = new EventEmitter<SchemaObject>();

  @ViewChild('opTextarea') opTextarea!: Popover;

  private zone = inject(NgZone);

  text = '';
  selectedColumn: SchemaObject | undefined;

  // PrimeNG emits onHide outside the zone, so the page would keep showing and editing old objects.
  onOverlayHide(): void {
    const column = this.selectedColumn!;
    if (this.text === (column.description ?? '')) return;

    if (this.text) column.description = this.text;
    else delete column.description;
    this.zone.run(() => this.schemaUpdated.emit(this.selectedColumn));
  }

  toggleOverlay(event: Event, selectedRowData: SchemaObject): void {
    this.selectedColumn = selectedRowData;
    this.text =
      selectedRowData.description !== undefined
        ? selectedRowData.description
        : '';
    this.opTextarea.toggle(event);
  }
}
