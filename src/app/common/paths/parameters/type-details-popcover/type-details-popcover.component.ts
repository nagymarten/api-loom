import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  OnInit,
  inject,
  NgZone,
} from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { Popover, PopoverModule } from 'primeng/popover';
import { ChipModule } from 'primeng/chip';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TranslateModule } from '@ngx-translate/core';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';

interface FormatOption {
  label: string;
  value: string;
}
import {
  SchemaObject,
  ParameterObject,
} from '../../../../models/swagger.types';

type ParameterField =
  'style' | 'explode' | 'allowEmptyValue' | 'allowReserved' | 'deprecated';

@Component({
  selector: 'app-type-details-popcover',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    PopoverModule,
    SelectModule,
    ChipModule,
    ToggleSwitchModule,
    TranslateModule,
    FormsModule,
    InputTextModule,
  ],
  templateUrl: './type-details-popcover.component.html',
  styleUrl: './type-details-popcover.component.css',
})
export class TypeDetailsPopcoverComponent implements OnInit {
  private static instances = 0;
  readonly uid = `parameter-popover-${TypeDetailsPopcoverComponent.instances++}`;

  @Input() contentType: string | undefined;
  @Input() param!: ParameterObject;
  @Input() specVersion: string | undefined;

  @ViewChild('op') op!: Popover;

  @Output() paramUpdateOnClose = new EventEmitter<ParameterObject>();

  private zone = inject(NgZone);

  styles = [
    { label: 'None', value: 'none' },
    { label: 'Form', value: 'form' },
    { label: 'Simple', value: 'simple' },
  ];

  formatOptionsIntegers: FormatOption[] = [
    { label: 'none', value: 'none' },
    { label: 'int32', value: 'int32' },
    { label: 'int64', value: 'int64' },
  ];

  formatOptionsNumbers: FormatOption[] = [
    { label: 'none', value: 'none' },
    { label: 'float', value: 'float' },
    { label: 'double', value: 'double' },
  ];

  formatOptionsGeneral: FormatOption[] = [
    { label: 'none', value: 'none' },
    { label: 'date-time', value: 'date-time' },
    { label: 'email', value: 'email' },
    { label: 'uuid', value: 'uuid' },
  ];

  formatOptions: FormatOption[] = [];

  format: FormatOption = { label: 'none', value: 'none' };
  enumValues: string[] = [];
  newEnum = '';
  defaultValue = '';
  example = '';
  uniqueItems = false;
  deprecated = false;
  allowEmptyValue = false;
  allowReserved = false;
  minItems: number | null = null;
  maxItems: number | null = null;
  minLength: number | null = null;
  maxLength: number | null = null;
  explode = false;
  pattern = '';
  style = '';
  minimum: number | null = null;
  exclusiveMinimum = false;
  maximum: number | null = null;
  exclusiveMaximum = false;
  multipleOf: number | null = null;

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    const target = (
      this.isV2 ? this.param : this.param?.schema || {}
    ) as SchemaObject;

    this.deprecated = !!this.parameterField('deprecated');
    this.style = (this.parameterField('style') as string) ?? '';
    this.allowEmptyValue = !!this.parameterField('allowEmptyValue');
    this.allowReserved = !!this.parameterField('allowReserved');
    this.explode = !!(this.parameterField('explode') ?? this.explodesByDefault);
    if (this.style && !this.styles.some(({ value }) => value === this.style)) {
      this.styles = [...this.styles, { label: this.style, value: this.style }];
    }

    this.setFormatOptions(target.format);
    this.defaultValue = this.toText(target.default);
    this.example = this.toText(target.example);
    this.enumValues = (target.enum ?? []).map(String);

    this.multipleOf = target.multipleOf ?? null;
    this.pattern = target.pattern || '';
    this.minLength = target.minLength ?? null;
    this.maxLength = target.maxLength ?? null;
    this.uniqueItems = !!target.uniqueItems;
    this.minItems = target.minItems ?? null;
    this.maxItems = target.maxItems ?? null;

    if (typeof target.exclusiveMinimum === 'number') {
      this.minimum = target.exclusiveMinimum;
      this.exclusiveMinimum = true;
    } else {
      this.exclusiveMinimum = !!target.exclusiveMinimum;
      this.minimum = target.minimum ?? null;
    }

    if (typeof target.exclusiveMaximum === 'number') {
      this.maximum = target.exclusiveMaximum;
      this.exclusiveMaximum = true;
    } else {
      this.exclusiveMaximum = !!target.exclusiveMaximum;
      this.maximum = target.maximum ?? null;
    }
  }

  private get explodesByDefault(): boolean {
    if (this.isV2) return false;
    if (this.style) return this.style === 'form';
    return ['query', 'cookie'].includes(this.param?.in ?? '');
  }

  get effectiveType(): string | string[] | undefined {
    return this.specVersion === '2.0'
      ? this.param?.type
      : this.param?.schema?.type;
  }

  get isV2(): boolean {
    return this.specVersion === '2.0';
  }

  get isNumeric(): boolean {
    return this.effectiveType === 'number' || this.effectiveType === 'integer';
  }

  get isArray(): boolean {
    return this.effectiveType === 'array';
  }

  get isString(): boolean {
    return this.effectiveType === 'string';
  }

  get target(): SchemaObject {
    return (
      this.isV2 ? this.param : (this.param.schema ||= {})
    ) as SchemaObject;
  }

  get isBoolean(): boolean {
    return this.effectiveType === 'boolean';
  }

  get isAny(): boolean {
    return this.effectiveType === 'any';
  }

  /** A field of the parameter. Earlier versions of the editor stored it in the schema. */
  private parameterField(key: ParameterField): unknown {
    return (
      (this.param as SchemaObject | undefined)?.[key] ??
      this.param?.schema?.[key]
    );
  }

  private setParameterField(key: ParameterField, value: unknown): void {
    this.write(this.param, key, value);
    if (this.param.schema) delete this.param.schema[key];
  }

  private write(target: object, key: string, value: unknown): void {
    const fields = target as Record<string, unknown>;
    if (value === undefined || value === null || value === '') {
      delete fields[key];
    } else {
      fields[key] = value;
    }
  }

  private toText(value: unknown): string {
    if (value === undefined || value === null) return '';
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }

  /** The typed text as a value of the parameter's type, or as text when it is none. */
  private toValue(text: string): unknown {
    if (this.isNumeric) {
      return text.trim() && Number.isFinite(Number(text)) ? Number(text) : text;
    }
    if (this.isBoolean && /^(true|false)$/.test(text)) return text === 'true';
    if (this.isArray && text.trim().startsWith('[')) {
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }
    return text;
  }

  private writeLimit(
    limit: 'minimum' | 'maximum',
    value: number | null,
    exclusive: boolean,
  ): void {
    const exclusiveKey =
      limit === 'minimum' ? 'exclusiveMinimum' : 'exclusiveMaximum';
    const isNumeric = exclusive && !!this.specVersion?.startsWith('3.1');
    const flag = exclusive && value !== null ? true : undefined;

    this.write(this.target, limit, isNumeric ? undefined : value);
    this.write(this.target, exclusiveKey, isNumeric ? value : flag);
  }

  onDeprecatedToggle(): void {
    this.setParameterField('deprecated', this.deprecated || undefined);
  }

  onExplodeToggle(): void {
    this.setParameterField('explode', this.explode);
  }

  onUniqueItemsToggle(): void {
    this.write(this.target, 'uniqueItems', this.uniqueItems || undefined);
  }

  onAllowEmptyValueToggle(): void {
    this.setParameterField(
      'allowEmptyValue',
      this.allowEmptyValue || undefined,
    );
  }

  onAllowReservedToggle(): void {
    this.setParameterField('allowReserved', this.allowReserved || undefined);
  }

  onFormatChange(): void {
    const format = this.format?.value;
    this.write(this.target, 'format', format === 'none' ? undefined : format);
  }

  onMinItemsChange(): void {
    this.write(this.target, 'minItems', this.minItems);
  }

  onMaxItemsChange(): void {
    this.write(this.target, 'maxItems', this.maxItems);
  }

  private setFormatOptions(format: string | null | undefined): void {
    if (this.effectiveType === 'integer') {
      this.formatOptions = this.formatOptionsIntegers;
    } else if (this.effectiveType === 'number') {
      this.formatOptions = this.formatOptionsNumbers;
    } else {
      this.formatOptions = this.formatOptionsGeneral;
    }

    const value = format || 'none';
    if (!this.formatOptions.some((option) => option.value === value)) {
      this.formatOptions = [...this.formatOptions, { label: value, value }];
    }
    this.format = this.formatOptions.find((option) => option.value === value)!;
  }

  openPopover(event: Event) {
    this.load();
    this.op.toggle(event);
  }

  // PrimeNG emits onHide outside the zone.
  onHide(): void {
    this.zone.run(() => this.paramUpdateOnClose.emit(this.param));
  }

  addEnum(): void {
    const text = this.newEnum.trim();
    if (text && !this.enumValues.includes(text)) {
      this.enumValues.push(text);
      ((this.target.enum ??= []) as unknown[]).push(this.toValue(text));
    }
    this.newEnum = '';
  }

  onDefaultChange(): void {
    this.write(this.target, 'default', this.toValue(this.defaultValue));
  }

  onStyleChange(): void {
    this.setParameterField(
      'style',
      this.style === 'none' ? undefined : this.style,
    );
  }

  onExampleChange(): void {
    this.write(this.target, 'example', this.toValue(this.example));
  }

  onPatternChange(): void {
    this.write(this.target, 'pattern', this.pattern);
  }

  onMinLengthChange(): void {
    this.write(this.target, 'minLength', this.minLength);
  }

  onMaxLengthChange(): void {
    this.write(this.target, 'maxLength', this.maxLength);
  }

  onMinimumChange(): void {
    this.writeLimit('minimum', this.minimum, this.exclusiveMinimum);
  }

  onMaximumChange(): void {
    this.writeLimit('maximum', this.maximum, this.exclusiveMaximum);
  }

  onExclusiveMinimumToggle(): void {
    this.onMinimumChange();
  }

  onExclusiveMaximumToggle(): void {
    this.onMaximumChange();
  }

  onMultipleOfChange(): void {
    this.write(this.target, 'multipleOf', this.multipleOf);
  }

  removeEnum(index: number): void {
    this.enumValues.splice(index, 1);
    this.target.enum?.splice(index, 1);
    if (!this.target.enum?.length) delete this.target.enum;
  }
}
