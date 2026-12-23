import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { TabMenuModule } from 'primeng/tabmenu';
import { TextareaModule } from 'primeng/textarea';
import { ReactiveFormsModule, FormControl, FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { Clipboard } from '@angular/cdk/clipboard';
import { ToastModule } from 'primeng/toast';
import { RippleModule } from 'primeng/ripple';
import { TranslateModule } from '@ngx-translate/core';
import { TabsModule } from 'primeng/tabs';
import { ListboxModule } from 'primeng/listbox';
import { TooltipModule } from 'primeng/tooltip';
import { FloatLabelModule } from 'primeng/floatlabel';
import { SchemaObject } from '../../../models/swagger.types';

@Component({
  selector: 'app-schema-examples',
  imports: [
    CommonModule,
    TabMenuModule,
    TextareaModule,
    ReactiveFormsModule,
    ButtonModule,
    ToastModule,
    RippleModule,
    TranslateModule,
    TabsModule,
    ListboxModule,
    FormsModule,
    TooltipModule,
    FloatLabelModule,
  ],
  templateUrl: './schema-examples.component.html',
  styleUrls: ['./schema-examples.component.css'],
  providers: [MessageService],
})
export class SchemaExamplesComponent implements OnChanges {
  @Input() selectedSchema!: SchemaObject;
  @Output() exampleChanged = new EventEmitter<string>();

  responseExamples: { label: string; index: number }[] = [];
  activeItem: { label: string; index: number } | null = null;
  examplesControl = new FormControl('');
  currentIndex = 0;
  selectedExample: unknown = null;
  selectedExamples: unknown[] = [];

  constructor(
    private clipboard: Clipboard,
    private toastMessageService: MessageService,
  ) {}

  ngOnChanges(): void {
    this.initializeExamples();
  }

  generateExampleFromSchema(schema: SchemaObject): unknown {
    if (!schema || typeof schema !== 'object') return null;

    switch (schema.type) {
      case 'string':
        return schema.example || schema.default || 'string_example';
      case 'number':
        return schema.example || schema.default || 0;
      case 'integer':
        return schema.example || schema.default || 0;
      case 'boolean':
        return schema.example || schema.default || true;
      case 'array':
        if (schema.items) {
          return [this.generateExampleFromSchema(schema.items)];
        }
        return [];
      //TODO: Make it right
      case 'dictonary':
        if (schema.items) {
          return [this.generateExampleFromSchema(schema.items)];
        }
        return [];
      case 'object': {
        const exampleObject: Record<string, unknown> = {};
        if (schema.properties) {
          for (const key in schema.properties) {
            if (Object.prototype.hasOwnProperty.call(schema.properties, key)) {
              exampleObject[key] = this.generateExampleFromSchema(
                schema.properties[key],
              );
            }
          }
        }
        return exampleObject;
      }
      case 'null':
        return null;
      default:
        return 'unknown_type';
    }
  }

  initializeExamples(): void {
    const examples = this.selectedSchema?.examples ?? [];
    this.responseExamples = examples.map(
      (_example: unknown, index: number) => ({
        label: `Example ${index + 1}`,
        index: index,
      }),
    );

    if (!this.responseExamples[this.currentIndex]) this.currentIndex = 0;
    this.activeItem = this.responseExamples[this.currentIndex] ?? null;
    this.setExampleValue(this.currentIndex);
  }

  onExampleSelectFromList(): void {
    this.saveCurrentExample();
    if (this.activeItem) {
      this.currentIndex = this.activeItem.index;
      this.setExampleValue(this.currentIndex);
    }
  }

  onExampleSelect(index: number): void {
    this.saveCurrentExample();
    this.currentIndex = index;
    this.setExampleValue(index);
  }

  setExampleValue(index: number): void {
    const example = this.selectedSchema?.examples?.[index];
    this.examplesControl.setValue(
      example === undefined ? '' : JSON.stringify(example, null, 2),
    );
  }

  saveCurrentExample(event?: Event & { value?: string }): void {
    const examples = this.selectedSchema?.examples;
    if (!examples?.[this.currentIndex]) return;

    try {
      let newValue: string | null;

      if (
        event &&
        event.target &&
        (event.target as HTMLTextAreaElement).value !== undefined
      ) {
        newValue = (event.target as HTMLTextAreaElement).value;
      } else if (event && event.value !== undefined) {
        newValue = event.value;
      } else {
        newValue = this.examplesControl.value;
      }

      const updatedExample = JSON.parse(newValue || '{}');
      if (
        JSON.stringify(updatedExample) ===
        JSON.stringify(examples[this.currentIndex])
      ) {
        return;
      }
      examples[this.currentIndex] = updatedExample;
      this.exampleChanged.emit(newValue!);
    } catch (error) {
      console.error('Invalid JSON format:', error);
    }
  }

  generateAndAddExample(): void {
    const newExample = this.generateExampleFromSchema(this.selectedSchema);
    const examples = (this.selectedSchema.examples ??= []);
    examples.push(newExample);

    this.currentIndex = examples.length - 1;
    this.initializeExamples();
    this.exampleChanged.emit(this.examplesControl.value!);
  }

  copyExample(): void {
    const exampleText = this.examplesControl.value;
    if (exampleText) {
      this.clipboard.copy(exampleText);
      this.toastMessageService.add({
        severity: 'info',
        summary: 'Copied',
        detail: 'Example copied to clipboard',
      });
    }
  }

  deleteExample(): void {
    const examples = this.selectedSchema?.examples;
    if (!examples?.length) return;

    examples.splice(this.currentIndex, 1);
    if (examples.length === 0) delete this.selectedSchema.examples;

    this.currentIndex = Math.max(0, this.currentIndex - 1);
    this.initializeExamples();
    this.exampleChanged.emit(this.examplesControl.value!);
  }
}
