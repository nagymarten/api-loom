import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { TabMenuModule } from 'primeng/tabmenu';
import { InputTextModule } from 'primeng/inputtext';
import { ReactiveFormsModule, FormControl, FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { Clipboard } from '@angular/cdk/clipboard';
import { ToastModule } from 'primeng/toast';
import { RippleModule } from 'primeng/ripple';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ListboxModule } from 'primeng/listbox';
import { FloatLabel } from 'primeng/floatlabel';
import { TooltipModule } from 'primeng/tooltip';
import { TextareaModule } from 'primeng/textarea';

function asJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// The field shows strings without quotes, so the old value decides what "1.1" or "true" means.
function readValue(text: string, before: unknown): unknown {
  const value = asJson(text);
  if (value === undefined) return text;
  if (typeof value === 'object' && value !== null) return value;
  if (typeof before === 'string' && asJson(before) !== undefined) return text;

  const losesDigits = typeof value === 'number' && String(value) !== text;
  return losesDigits && typeof before !== 'number' ? text : value;
}

@Component({
  selector: 'app-schema-extensions',
  imports: [
    CommonModule,
    TabMenuModule,
    InputTextModule,
    ReactiveFormsModule,
    ButtonModule,
    ToastModule,
    RippleModule,
    TranslateModule,
    ListboxModule,
    FormsModule,
    FloatLabel,
    TooltipModule,
    TextareaModule,
  ],
  providers: [MessageService],
  templateUrl: './schema-extensions.component.html',
  styleUrl: './schema-extensions.component.css',
})
export class SchemaExtensionsComponent implements OnChanges {
  @Input() selectedSchema!: object;
  @Input() nameOfId: string | undefined;
  @Output() extensionChanged = new EventEmitter<string | object>();

  extensions: { label: string; fullKey: string; index: number }[] = [];
  activeItem: { label: string; fullKey: string; index: number } | null = null;
  extensionsControl = new FormControl('');
  currentIndex = 0;
  selectedExtensionName = '';
  oldExtensionName = '';
  private shownText = '';

  constructor(
    private clipboard: Clipboard,
    private toastMessageService: MessageService,
    private translate: TranslateService,
  ) {}

  // Reading must not emit: the parent's save replaces the input, which reads again.
  ngOnChanges(): void {
    this.initializeExtensions(this.extensions[this.currentIndex]?.fullKey);
  }

  initializeExtensions(selectKey?: string): void {
    this.extensions = Object.keys(this.selectedSchema ?? {})
      .filter((key) => key.startsWith('x-') && key !== `x-${this.nameOfId}`)
      .map((key, index) => ({
        label: key.replace(/^x-/, ''),
        fullKey: key,
        index,
      }));

    this.activeItem =
      this.extensions.find((item) => item.fullKey === selectKey) ??
      this.extensions[0] ??
      null;
    this.currentIndex = this.activeItem?.index ?? -1;
    this.setExtensionName(this.currentIndex);
    this.setExtensionValue(this.currentIndex);
  }

  onExtensionSelectFromList(): void {
    if (this.activeItem) {
      this.currentIndex = this.activeItem.index;
      this.setExtensionValue(this.currentIndex);
      this.setExtensionName(this.currentIndex);
    }
  }

  setExtensionValue(index: number): void {
    const selectedExtension = this.extensions[index];
    const extensionValue = selectedExtension
      ? (this.selectedSchema as Record<string, unknown>)[
          selectedExtension.fullKey
        ]
      : undefined;

    let extensionString = '';

    if (typeof extensionValue === 'object' && extensionValue !== null) {
      extensionString = JSON.stringify(extensionValue, null, 2);
    } else if (typeof extensionValue === 'string') {
      extensionString = extensionValue.trim();
    } else if (extensionValue !== undefined) {
      extensionString = String(extensionValue);
    }

    this.shownText = extensionString;
    this.extensionsControl.setValue(extensionString);
  }

  setExtensionName(index: number): void {
    const label = this.extensions[index]?.label ?? '';
    this.selectedExtensionName = label;
    this.oldExtensionName = label;
  }

  saveCurrentExtension(): void {
    const selected = this.extensions[this.currentIndex];
    if (!selected) return;

    if (!this.selectedExtensionName.replace(/^x-/, '').trim()) {
      this.selectedExtensionName = this.oldExtensionName;
    }

    const text = this.extensionsControl.value ?? '';
    const renamed = this.selectedExtensionName !== this.oldExtensionName;
    if (!renamed && text === this.shownText) return;

    const schema = this.selectedSchema as Record<string, unknown>;
    const name = this.selectedExtensionName;
    const newKey = !renamed
      ? selected.fullKey
      : name.startsWith('x-')
        ? name
        : `x-${name}`;
    const before = schema[selected.fullKey];
    const value =
      text === this.shownText ? before : readValue(text.trim(), before);

    const broken = typeof value === 'string' && /^[{[]/.test(value);
    if (broken && before instanceof Object) {
      this.toastMessageService.add({
        severity: 'warn',
        summary: this.translate.instant('TOAST.WARNING'),
        detail: this.translate.instant('SCHEMAS.EXTENSIONS.INVALID_JSON'),
      });
      return;
    }

    if (newKey !== selected.fullKey && newKey in schema) {
      this.setExtensionName(this.currentIndex);
      this.toastMessageService.add({
        severity: 'warn',
        summary: this.translate.instant('TOAST.WARNING'),
        detail: this.translate.instant('SCHEMAS.EXTENSIONS.NAME_TAKEN'),
      });
      return;
    }

    if (newKey !== selected.fullKey) delete schema[selected.fullKey];
    schema[newKey] = value;

    this.initializeExtensions(newKey);
    this.extensionChanged.emit(this.selectedSchema);
  }

  generateAndAddExtension(): void {
    if (!this.selectedSchema) {
      console.error('No schema selected to add an extension.');
      return;
    }

    const extensionKey = `x-custom-extension-${Date.now()}`;

    (this.selectedSchema as Record<string, unknown>)[extensionKey] = 'Example';

    this.initializeExtensions(extensionKey);
    this.extensionChanged.emit(this.selectedSchema);
  }

  copyExample(): void {
    const extensionText = this.extensionsControl.value;
    if (extensionText) {
      this.clipboard.copy(extensionText);
      this.toastMessageService.add({
        severity: 'info',
        summary: 'Copied',
        detail: 'Extension copied to clipboard',
      });
    }
  }

  deleteExtension(): void {
    if (!this.selectedSchema || this.currentIndex === -1) {
      console.warn('No schema or extension selected for deletion.');
      return;
    }

    const selectedExtensionKey = this.extensions[this.currentIndex]?.fullKey;

    if (selectedExtensionKey && selectedExtensionKey in this.selectedSchema) {
      delete (this.selectedSchema as Record<string, unknown>)[
        selectedExtensionKey
      ];

      this.initializeExtensions();
      this.extensionChanged.emit(this.selectedSchema);
    } else {
      console.warn('Selected extension key not found in the schema.');
    }
  }
}
