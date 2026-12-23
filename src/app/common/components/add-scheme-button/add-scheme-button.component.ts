import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { ChipModule } from 'primeng/chip';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MenuItem, TreeNode } from 'primeng/api';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { ScrollerModule } from 'primeng/scroller';
import { SchemaRow } from '../../../models/swagger.types';

interface Type {
  name: string;
}

@Component({
  selector: 'app-add-scheme-button',
  imports: [
    CommonModule,
    InputGroupModule,
    InputGroupAddonModule,
    ChipModule,
    InputTextModule,
    ButtonModule,
    FormsModule,
    TooltipModule,
    DividerModule,
    ScrollerModule,
  ],
  templateUrl: './add-scheme-button.component.html',
  styleUrl: './add-scheme-button.component.css',
})
export class AddSchemeButtonComponent {
  @Input() rowData!: SchemaRow;
  @Input() col!: { field: string };
  @Input() jsonTree!: TreeNode<SchemaRow>[];

  @Output() addScheme = new EventEmitter<Event>();

  responseExamples: MenuItem[] = [];
  activeItem!: MenuItem;
  types: Type[] | undefined;
  selectedType: Type | undefined;
  combineTypes: Type[] | undefined;

  showAddPropertyForm = false;
  scrollHeight!: string;
  selectedCombineType!: string;

  onAddSchemeClick(event: Event) {
    this.addScheme.emit(event);
  }
}
