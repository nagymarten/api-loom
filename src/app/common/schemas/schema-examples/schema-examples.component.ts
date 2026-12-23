import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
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
import {
  ExtendedSwaggerSpec,
  SchemaObject,
} from '../../../models/swagger.types';
import { exampleOf } from '../../utils/example';

@Component({
  selector: 'app-schema-examples',
  imports: [
    CommonModule,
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
  @Input() spec: ExtendedSwaggerSpec | null = null;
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

  /** The single `example` first, then the `examples` list of OpenAPI 3.1. */
  get examples(): unknown[] {
    const { example, examples } = this.selectedSchema ?? {};
    return [
      ...(example === undefined ? [] : [example]),
      ...(Array.isArray(examples) ? examples : []),
    ];
  }

  /** Before OpenAPI 3.1 a schema has one example at most. */
  get canAdd(): boolean {
    return this.hasExampleList || this.examples.length === 0;
  }

  private get hasExampleList(): boolean {
    return !this.spec?.swagger && !this.spec?.openapi?.startsWith('3.0');
  }

  private storeExamples(examples: unknown[]): void {
    const schema = this.selectedSchema;
    const list = [...examples];
    const hasSingle = schema.example !== undefined || !this.hasExampleList;

    if (hasSingle && list.length) schema.example = list.shift();
    else delete schema.example;

    if (list.length) schema.examples = list;
    else delete schema.examples;
  }

  initializeExamples(): void {
    const examples = this.examples;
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
    const example = this.examples[index];
    this.examplesControl.setValue(
      example === undefined ? '' : JSON.stringify(example, null, 2),
    );
  }

  saveCurrentExample(event?: Event & { value?: string }): void {
    const examples = this.examples;
    if (this.currentIndex >= examples.length) return;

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
      this.storeExamples(examples);
      this.exampleChanged.emit(newValue!);
    } catch (error) {
      console.error('Invalid JSON format:', error);
    }
  }

  generateAndAddExample(): void {
    if (!this.canAdd) return;

    const schema = { ...this.selectedSchema };
    delete schema.example;
    delete schema.examples;
    const examples = [...this.examples, exampleOf(schema, this.spec)];
    this.storeExamples(examples);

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
    const examples = this.examples;
    if (!examples.length) return;

    const isSingle =
      this.currentIndex === 0 && this.selectedSchema.example !== undefined;
    if (isSingle) delete this.selectedSchema.example;
    examples.splice(this.currentIndex, 1);
    this.storeExamples(examples);

    this.currentIndex = Math.max(0, this.currentIndex - 1);
    this.initializeExamples();
    this.exampleChanged.emit(this.examplesControl.value!);
  }
}
