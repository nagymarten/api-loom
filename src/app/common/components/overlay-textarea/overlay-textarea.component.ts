import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { OverlayPanelModule } from 'primeng/overlaypanel';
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
    OverlayPanelModule,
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

  text = '';
  selectedColumn: SchemaObject | undefined;

  onOverlayHide(): void {
    this.selectedColumn!.description = this.text;
    this.schemaUpdated.emit(this.selectedColumn);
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
