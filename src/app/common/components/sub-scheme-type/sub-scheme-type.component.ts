import { CommonModule } from '@angular/common';
import {
  Component,
  Input,
  ViewChild,
  OnInit,
  Output,
  EventEmitter,
  ElementRef,
} from '@angular/core';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { ChipModule } from 'primeng/chip';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MenuItem } from 'primeng/api';
import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { ScrollerModule } from 'primeng/scroller';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PanelModule } from 'primeng/panel';
import { EnumOverlayPanelComponent } from '../enum-overlay-panel/enum-overlay-panel.component';
import { ApiDataService } from '../../../services/api-data.service';
import { modelsOf } from '../../utils/models';
import {
  allowsOtherProperties,
  isExclusive,
  limitOf,
  setSchemaField,
} from '../../utils/schema-fields';
import { TranslateModule } from '@ngx-translate/core';
import { TabsModule } from 'primeng/tabs';
import { MultiSelectModule } from 'primeng/multiselect';

interface Type {
  name: string;
}
import {
  SchemaObject,
  NamedSchema,
  SchemaRow,
} from '../../../models/swagger.types';

@Component({
  selector: 'app-sub-scheme-type',
  imports: [
    CommonModule,
    InputGroupModule,
    InputGroupAddonModule,
    ChipModule,
    InputTextModule,
    ButtonModule,
    SelectModule,
    FormsModule,
    TooltipModule,
    DividerModule,
    ScrollerModule,
    ToggleSwitchModule,
    PanelModule,
    EnumOverlayPanelComponent,
    SubSchemeTypeComponent,
    TranslateModule,
    TabsModule,
    MultiSelectModule,
  ],
  templateUrl: './sub-scheme-type.component.html',
  styleUrl: './sub-scheme-type.component.css',
})
export class SubSchemeTypeComponent implements OnInit {
  @Input() rowData!: SchemaRow;
  @Input() selectedCol!: SchemaObject;
  @Input() apiSchemas!: NamedSchema[];
  @Input() selectedSchema!: SchemaObject;
  @Input() selectedSchemaName!: string;
  @Input() selectedArrayItems!: SchemaObject;

  @ViewChild('scroller') scroller!: ElementRef;

  @Output() updateRow = new EventEmitter<string>();
  @Output() schemaUpdated = new EventEmitter<SchemaObject>();

  responseExamples: MenuItem[] = [
    { label: 'Type', icon: 'pi pi-fw pi-tag' },
    { label: 'Components', icon: 'pi pi-fw pi-cog' },
    { label: 'Combine Schemas', icon: 'pi pi-fw pi-th-large' },
  ];
  activeItem!: MenuItem;
  types: Type[] = [
    { name: 'object' },
    { name: 'array' },
    { name: 'integer' },
    { name: 'number' },
    { name: 'string' },
    { name: 'boolean' },
    { name: 'enum' },
    { name: 'dictionary' },
  ];
  selectedType: Type | undefined;
  intFormats: Type[] = [{ name: 'int32' }, { name: 'int64' }];
  selectedIntType: Type | undefined;
  combineTypes: Type[] = [{ name: 'AND' }, { name: 'XOR' }, { name: 'OR' }];
  showAddPropertyForm = false;
  scrollHeight = '250px';
  selectedCombineType: Type | undefined;
  selectedRefSchema = '';
  selectedBehavior: Type | undefined;
  default = '';
  example = '';
  minimum: number | null = null;
  maximum: number | null = null;
  multipleOf: number | null = null;
  exclusiveMin = false;
  exclusiveMax = false;
  deprecated = false;
  allow_additional_properties = false;
  apiSchemasS = Array.from({ length: 50 }, (_, i) => ({
    name: `Item ${i + 1}`,
  }));

  //Object
  minProperties: number | null = null;
  maxProperties: number | null = null;
  allowAdditionalProperties = true;
  deprecatedObject = false;
  isNullableObject = false;

  //String
  selectedStringFormat: Type | undefined;
  selectedStringBehavior: Type | undefined;
  defaultString = '';
  exampleString = '';
  stringPattern = '';
  stringMinLength: number | null = null;
  stringMaxLength: number | null = null;
  isStringDeprecated = false;
  isNullableString = false;

  //Integer
  selectedIntegerFormat: Type | undefined;
  selectedIntegerBehavior: Type | undefined;
  defaultInteger = '';
  exampleInteger = '';
  minimumInteger: number | null = null;
  maximumInteger: number | null = null;
  multipleOfInteger: number | null = null;
  exclusiveMinInteger = false;
  exclusiveMaxInteger = false;
  deprecatedInteger = false;
  isNullableInteger = false;

  //Number
  selectedNumberFormat: Type | undefined;
  selectedNumberBehavior: Type | undefined;
  defaultNumber = '';
  exampleNumber = '';
  minimumNumber: number | null = null;
  maximumNumber: number | null = null;
  multipleOfNumber: number | null = null;
  exclusiveMinNumber = false;
  exclusiveMaxNumber = false;
  deprecatedNumber = false;
  isNullableNumber = false;

  //Boolean
  selectedBooleanBehavior: Type | undefined;
  defaultBoolean: Type | undefined;
  deprecatedBoolean = false;
  isNullableBoolean = false;

  //Enum
  selectedEnumBehavior: Type | undefined;
  deprecatedEnum = false;
  enumDefault: string | null = null;
  enumExample: string | null = null;
  enumValue = '';
  enumValues: string[] = [];
  showEnumInput = false;

  //Array
  selectedArrayBehavior: Type | undefined;
  minArrayItems: number | null = null;
  maxArrayItems: number | null = null;
  uniqueArrayItems = false;
  deprecatedArray = false;
  arrayItemsSub: SchemaObject | false | null = null;
  isNullableArray = false;
  arrayItems: SchemaObject | false | null = null;

  //Dictionary
  selectedDictionaryBehavior: Type | undefined;
  minDictionaryProperties: number | null = null;
  maxDictionaryProperties: number | null = null;
  deprecatedDictionary = false;
  additionalPropertiesDisc: SchemaObject | null | undefined = null;

  minItems: number | null = null;
  maxItems: number | null = null;
  uniqueItems = false;

  stringFormats: Type[] = [
    { name: 'None' },
    { name: 'byte' },
    { name: 'binary' },
    { name: 'date' },
    { name: 'date-time' },
    { name: 'password' },
    { name: 'email' },
    { name: 'time' },
    { name: 'duration' },
    { name: 'idn-email' },
    { name: 'hostname' },
    { name: 'idn-hostname' },
    { name: 'ipv4' },
    { name: 'ipv6' },
    { name: 'uri' },
    { name: 'uri-reference' },
    { name: 'uuid' },
    { name: 'uri-template' },
    { name: 'json-pointer' },
    { name: 'relative-json-pointer' },
    { name: 'regex' },
  ];

  behaviorOptions: Type[] = [
    { name: 'Read/Write' },
    { name: 'ReadOnly' },
    { name: 'WriteOnly' },
  ];

  numberFormats = [{ name: 'float' }, { name: 'double' }];

  booleanDefaults = [{ name: 'true' }, { name: 'false' }];
  activeTabIndex = 0;
  isMultiselect = false;
  multiselectTypes: Type[] = [
    { name: 'object' },
    { name: 'array' },
    { name: 'integer' },
    { name: 'number' },
    { name: 'string' },
    { name: 'boolean' },
  ];
  selectedRef: SchemaObject | undefined;
  filteredSchemas: NamedSchema[] = [];
  searchQuery = '';
  selectedMultipleTypes: Type[] = [];
  temporaryMultiSelectMenu: MenuItem[] = [];
  minimumMultiselect: number | null = null;
  maximumMultiselect: number | null = null;
  exclusiveMinMultiselect = false;
  exclusiveMaxMultiselect = false;
  deprecatedMultiselect = false;
  stringMultiselectPattern = '';
  stringMultiselectMinLength: number | null = null;
  stringMultiselectMaxLength: number | null = null;
  selectedMultiselectBehavior: Type | undefined;
  minMultiselectArrayItems: number | null = null;
  maxMultiselectArrayItems: number | null = null;
  uniqueMultiselectArrayItems = false;
  minMultiselectProperties: number | null = null;
  maxMultiselectProperties: number | null = null;
  allowMultiselectAdditionalProperties = true;
  multipleOfMultiselect: number | null = null;
  exampleMultiselect = '';
  defaultMultiselect = '';
  isNullableMultiselect = false;
  multipleFormats: Type[] = [];
  selectedMultipleFormat: Type | undefined;
  isMultiselectAndMoreThanOne = true;
  multiselectMenu: MenuItem[] = [
    { label: 'Object' },
    { label: 'Array' },
    { label: 'Integer' },
    { label: 'Number' },
    { label: 'String' },
    { label: 'Boolean' },
    { label: 'Common' },
  ];
  activeMultiselectTabIndex: string | number | undefined;

  //TODO: Fix to work

  constructor(private apiDataService: ApiDataService) {}

  ngOnInit() {
    if (Object.keys(this.selectedArrayItems || {}).length !== 0) {
      const cleanString = (value: string) =>
        value
          .replace(/\{\d+\}/g, '')
          .replace(/\s*or\s+null\s*$/i, '')
          .replace(/<[^>]*>/g, '')
          .trim();

      const extractRootType = (value: string): string => {
        const match = value.match(/^(\w+)\[/);
        if (match) {
          return match[1].trim();
        }
        return value.split(' or ')[0].trim();
      };

      const cleanedValue = cleanString(this.selectedArrayItems.type as string);
      const rootType = extractRootType(cleanedValue);

      const originalType = { name: rootType };
      this.selectedType = originalType;

      if (
        this.selectedArrayItems.type === 'object' ||
        this.selectedArrayItems.properties
      ) {
        this.minProperties = this.selectedArrayItems.minProperties ?? null;
        this.maxProperties = this.selectedArrayItems.maxProperties ?? null;
        this.allowAdditionalProperties = allowsOtherProperties(
          this.selectedArrayItems,
        );
        this.deprecated = this.selectedArrayItems.deprecated || false;
        this.isNullableObject = false;
      } else if (
        Array.isArray(this.selectedArrayItems.type) &&
        this.selectedArrayItems.type.includes('object') &&
        this.selectedArrayItems.type.includes('null')
      ) {
        this.minProperties = this.selectedArrayItems.minProperties ?? null;
        this.maxProperties = this.selectedArrayItems.maxProperties ?? null;
        this.allowAdditionalProperties = allowsOtherProperties(
          this.selectedArrayItems,
        );
        this.deprecated = this.selectedArrayItems.deprecated || false;
        this.isNullableObject = true;
      }
      if (this.selectedArrayItems.type === 'string') {
        this.selectedStringFormat = {
          name: (this.selectedArrayItems.format || null) as string,
        };
        if (this.selectedArrayItems.writeOnly) {
          this.selectedStringBehavior = { name: 'WriteOnly' };
        } else if (this.selectedArrayItems.readOnly) {
          this.selectedStringBehavior = { name: 'ReadOnly' };
        } else {
          this.selectedStringBehavior = { name: 'Read/Write' };
        }
        this.defaultString = (this.selectedArrayItems.default as string) ?? '';
        this.exampleString = (this.selectedArrayItems.example as string) ?? '';
        this.stringPattern = this.selectedArrayItems.pattern || '';
        this.stringMinLength = this.selectedArrayItems.minLength ?? null;
        this.stringMaxLength = this.selectedArrayItems.maxLength ?? null;
        this.isStringDeprecated = this.selectedArrayItems.deprecated || false;
        this.isNullableString = false;
      } else if (
        Array.isArray(this.selectedArrayItems.type) &&
        this.selectedArrayItems.type.includes('string') &&
        this.selectedArrayItems.type.includes('null')
      ) {
        this.selectedStringFormat = {
          name: (this.selectedArrayItems.format || null) as string,
        };
        if (this.selectedArrayItems.writeOnly) {
          this.selectedStringBehavior = { name: 'WriteOnly' };
        } else if (this.selectedArrayItems.readOnly) {
          this.selectedStringBehavior = { name: 'ReadOnly' };
        } else {
          this.selectedStringBehavior = { name: 'Read/Write' };
        }
        this.defaultString = (this.selectedArrayItems.default as string) ?? '';
        this.exampleString = (this.selectedArrayItems.example as string) ?? '';
        this.stringPattern = this.selectedArrayItems.pattern || '';
        this.stringMinLength = this.selectedArrayItems.minLength ?? null;
        this.stringMaxLength = this.selectedArrayItems.maxLength ?? null;
        this.isStringDeprecated = this.selectedArrayItems.deprecated || false;
        this.isNullableString = true;
      }

      if (this.selectedArrayItems.type === 'integer') {
        this.selectedIntegerFormat = {
          name: (this.selectedArrayItems.format || null) as string,
        };
        if (this.selectedArrayItems.writeOnly) {
          this.selectedIntegerBehavior = { name: 'WriteOnly' };
        } else if (this.selectedArrayItems.readOnly) {
          this.selectedIntegerBehavior = { name: 'ReadOnly' };
        } else {
          this.selectedIntegerBehavior = { name: 'Read/Write' };
        }
        this.defaultInteger = (this.selectedArrayItems.default as string) ?? '';
        this.exampleInteger = (this.selectedArrayItems.example as string) ?? '';
        this.minimumInteger = limitOf(this.selectedArrayItems, 'minimum');
        this.maximumInteger = limitOf(this.selectedArrayItems, 'maximum');
        this.multipleOfInteger = this.selectedArrayItems.multipleOf ?? null;
        this.exclusiveMinInteger = isExclusive(
          this.selectedArrayItems.exclusiveMinimum,
        );
        this.exclusiveMaxInteger = isExclusive(
          this.selectedArrayItems.exclusiveMaximum,
        );
        this.deprecatedInteger = this.selectedArrayItems.deprecated || false;
        this.isNullableInteger = false;
      } else if (
        Array.isArray(this.selectedArrayItems.type) &&
        this.selectedArrayItems.type.includes('integer') &&
        this.selectedArrayItems.type.includes('null')
      ) {
        this.selectedIntegerFormat = {
          name: (this.selectedArrayItems.format || null) as string,
        };
        if (this.selectedArrayItems.writeOnly) {
          this.selectedIntegerBehavior = { name: 'WriteOnly' };
        } else if (this.selectedArrayItems.readOnly) {
          this.selectedIntegerBehavior = { name: 'ReadOnly' };
        } else {
          this.selectedIntegerBehavior = { name: 'Read/Write' };
        }
        this.defaultInteger = (this.selectedArrayItems.default as string) ?? '';
        this.exampleInteger = (this.selectedArrayItems.example as string) ?? '';
        this.minimumInteger = limitOf(this.selectedArrayItems, 'minimum');
        this.maximumInteger = limitOf(this.selectedArrayItems, 'maximum');
        this.multipleOfInteger = this.selectedArrayItems.multipleOf ?? null;
        this.deprecatedInteger = this.selectedArrayItems.deprecated || false;
        this.exclusiveMinInteger = isExclusive(
          this.selectedArrayItems.exclusiveMinimum,
        );
        this.exclusiveMaxInteger = isExclusive(
          this.selectedArrayItems.exclusiveMaximum,
        );
        this.isNullableInteger = true;
      }

      if (this.selectedArrayItems.type === 'number') {
        const number = this.selectedArrayItems;
        this.selectedNumberFormat = { name: number.format as string };
        this.selectedNumberBehavior = this.behaviorOf(number);
        this.defaultNumber = (number.default as string) ?? '';
        this.exampleNumber = (number.example as string) ?? '';
        this.minimumNumber = limitOf(number, 'minimum');
        this.maximumNumber = limitOf(number, 'maximum');
        this.multipleOfNumber = number.multipleOf ?? null;
        this.exclusiveMinNumber = isExclusive(number.exclusiveMinimum);
        this.exclusiveMaxNumber = isExclusive(number.exclusiveMaximum);
        this.deprecatedNumber = number.deprecated || false;
      }

      if (this.selectedArrayItems.type === 'boolean') {
        const boolean = this.selectedArrayItems;
        this.selectedBooleanBehavior = this.behaviorOf(boolean);
        this.defaultBoolean = { name: String(!!boolean.default) };
        this.deprecatedBoolean = boolean.deprecated || false;
      }

      if (this.selectedArrayItems.type === 'array') {
        const arrayValue = this.selectedArrayItems;

        if (arrayValue.writeOnly) {
          this.selectedArrayBehavior = { name: 'WriteOnly' };
        } else if (arrayValue.readOnly) {
          this.selectedArrayBehavior = { name: 'ReadOnly' };
        } else {
          this.selectedArrayBehavior = { name: 'Read/Write' };
        }

        this.minArrayItems = arrayValue.minItems ?? null;
        this.maxArrayItems = arrayValue.maxItems ?? null;
        this.uniqueArrayItems = arrayValue.uniqueItems || false;
        this.deprecatedArray = arrayValue.deprecated || false;
        this.arrayItemsSub = arrayValue.items || false;
        this.isNullableArray = false;
      }

      if (this.selectedArrayItems.additionalProperties) {
        const dictionaryValue = this.selectedArrayItems;

        if (dictionaryValue.writeOnly) {
          this.selectedDictionaryBehavior = { name: 'WriteOnly' };
        } else if (dictionaryValue.readOnly) {
          this.selectedDictionaryBehavior = { name: 'ReadOnly' };
        } else {
          this.selectedDictionaryBehavior = { name: 'Read/Write' };
        }
        this.minDictionaryProperties = dictionaryValue.minProperties ?? null;
        this.maxDictionaryProperties = dictionaryValue.maxProperties ?? null;
        this.deprecatedDictionary = dictionaryValue.deprecated || false;
        this.additionalPropertiesDisc = dictionaryValue.additionalProperties;
      }
    }
    this.checkAndInitializeSelectedType();

    setTimeout(() => {
      this.scrollToSelected();
    }, 0);
  }

  private behaviorOf({ readOnly, writeOnly }: SchemaObject): Type {
    if (writeOnly) return { name: 'WriteOnly' };
    return { name: readOnly ? 'ReadOnly' : 'Read/Write' };
  }

  onSelectedMultipleTypesChange(
    selectedMultipleTypes: { name: string }[],
  ): void {
    this.selectedMultipleTypes = [];
    this.multipleFormats = [];

    selectedMultipleTypes.forEach((type) => {
      this.selectedMultipleTypes.push({ name: type.name.toLowerCase() });
    });

    if (this.selectedMultipleTypes.length >= 2) {
      this.isMultiselectAndMoreThanOne = true;
      this.selectedType = undefined;

      this.temporaryMultiSelectMenu = this.multiselectMenu.filter(
        (menuItem) =>
          menuItem.label !== 'Boolean' &&
          this.selectedMultipleTypes.some(
            (selectedType) =>
              menuItem.label &&
              (selectedType as Type).name === menuItem.label.toLowerCase(),
          ),
      );

      if (
        !this.temporaryMultiSelectMenu.some(
          (menuItem) => menuItem.label === 'Common',
        )
      ) {
        this.temporaryMultiSelectMenu.push({ label: 'Common' });
      }

      if (
        this.selectedMultipleTypes.some(
          (selectedType) => (selectedType as Type).name === 'integer',
        )
      ) {
        this.multipleFormats.push(...this.intFormats);
      }

      if (
        this.selectedMultipleTypes.some(
          (selectedType) => (selectedType as Type).name === 'number',
        )
      ) {
        this.multipleFormats.push(...this.numberFormats);
      }

      if (
        this.selectedMultipleTypes.some(
          (selectedType) => (selectedType as Type).name === 'string',
        )
      ) {
        this.multipleFormats.push(...this.stringFormats);
      }
    } else if (this.selectedMultipleTypes.length === 1) {
      this.isMultiselectAndMoreThanOne = false;
      this.selectedType = { name: this.selectedMultipleTypes[0].name };
    } else {
      this.isMultiselectAndMoreThanOne = false;
      this.selectedType = undefined;
    }

    this.updateRowData(this.selectedMultipleTypes.map((type) => type.name));
  }

  getTabIndex(label: string): number {
    const index = this.temporaryMultiSelectMenu.findIndex(
      (tab) => tab.label === label,
    );
    return index === -1 ? 9999 : index;
  }

  onMultislectChange(value: boolean) {
    this.isMultiselect = value;

    this.selectedMultipleTypes = [];

    if (this.isMultiselect && this.selectedMultipleTypes.length === 1) {
      this.selectedType = this.selectedMultipleTypes[0];
    } else if (this.selectedType) {
      this.selectedMultipleTypes.push(this.selectedType);
    }
  }

  toggleEnumInput() {
    this.showEnumInput = !this.showEnumInput;
  }

  addEnumValue() {
    this.enumValues.push('');
  }

  removeEnumValue(index: number) {
    this.enumValues.splice(index, 1);
  }

  clearEnumValues() {
    this.enumValues = [];
    this.showEnumInput = false;
  }

  checkAndInitializeSelectedType() {
    if (!this.selectedType) {
      console.warn('No type selected.');
      this.activeItem = this.responseExamples[0];
      return;
    }

    const selectedTypeName = this.selectedType.name;

    const isInCombineTypes = ['allOf', 'anyOf', 'oneOf'].includes(
      selectedTypeName,
    );

    const isSpecialType = [
      'array',
      'boolean',
      'integer',
      'dictionary',
      'number',
      'string',
      'enum',
      'object',
    ].includes(selectedTypeName);

    const isInReferences = this.apiSchemas.some(
      (schema: NamedSchema) => schema.name === selectedTypeName,
    );

    if (isInCombineTypes) {
      this.activeItem = this.responseExamples[2];
      this.handleSpecialType(selectedTypeName);
    } else if (isSpecialType) {
      this.activeItem = this.responseExamples[0];
      this.selectedType.name = selectedTypeName;
    } else if (isInReferences) {
      const matchedSchema = this.apiSchemas.find(
        (schema: NamedSchema) => schema.name === selectedTypeName,
      );
      if (matchedSchema) {
        this.selectedRefSchema = selectedTypeName;
        this.initializeFromSchema(matchedSchema as unknown as SchemaObject);
        this.activeItem = this.responseExamples[1];
        this.scrollToSelected();
      }
    } else {
      console.warn(
        `${selectedTypeName} is neither in combineTypes, references, nor a special type.`,
      );
    }
  }

  scrollToSelected(): void {
    if (this.selectedRefSchema) {
      const selectedElement = document.getElementById(
        `item-${this.selectedRefSchema}`,
      );
      if (selectedElement) {
        selectedElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  handleSpecialType(type: string) {
    switch (type) {
      case 'allOf':
        this.selectedCombineType = { name: 'AND' };

        break;
      case 'anyOf':
        this.selectedCombineType = { name: 'OR' };
        break;
      case 'oneOf':
        this.selectedCombineType = { name: 'XOR' };
        break;
      default:
        console.warn(`Unhandled special type: ${type}`);
        this.selectedCombineType = { name: '' };
    }
  }

  initializeFromSchema(schema: SchemaObject) {
    this.minProperties = schema.minProperties ?? null;
    this.maxProperties = schema.maxProperties ?? null;
    this.allowAdditionalProperties = allowsOtherProperties(schema);
    this.deprecated = schema.deprecated || false;
  }

  onFieldBlur(field: string, event: Event): void {
    this.onFieldChange(field, (event.target as HTMLInputElement).value);
  }

  onFieldChange(field: string, value: unknown): void {
    if (!this.selectedArrayItems) return;

    const spec = this.apiDataService.getSelectedSwaggerSpecValue();
    const numericExclusive = !!spec?.openapi?.startsWith('3.1');
    if (
      setSchemaField(
        this.selectedArrayItems,
        field,
        value,
        this,
        numericExclusive,
      )
    ) {
      this.updateSwaggerSpec();
    }
  }

  filterSchemas(): void {
    if (this.searchQuery.trim() === '') {
      this.filteredSchemas = [...this.apiSchemas];
    } else {
      const query = this.searchQuery.toLowerCase();

      this.filteredSchemas = this.apiSchemas.filter(
        (schema: { name: string }) => schema.name.toLowerCase().includes(query),
      );
    }

    if (this.selectedRefSchema) {
      const selectedRefIndex = this.filteredSchemas.findIndex(
        (schema) => schema.name === this.selectedRefSchema,
      );

      if (selectedRefIndex === -1) {
        const selectedSchemaObject = this.apiSchemas.find(
          (schema: { name: string }) => schema.name === this.selectedRefSchema,
        );
        if (selectedSchemaObject) {
          this.filteredSchemas.unshift(selectedSchemaObject);
        }
      } else {
        const [selectedRef] = this.filteredSchemas.splice(selectedRefIndex, 1);
        this.filteredSchemas.unshift(selectedRef);
      }
    }
  }

  updateSwaggerSpec(): void {
    const swaggerSpec = this.apiDataService.getSelectedSwaggerSpecValue();

    const models = modelsOf(swaggerSpec);
    if (models && this.selectedSchemaName) {
      models[this.selectedSchemaName] = this.selectedSchema;
    }

    this.apiDataService.saveSwaggerSpecToStorage(swaggerSpec!);
  }

  onOverlayHide(): void {
    if (this.selectedSchema) {
      this.schemaUpdated.emit(this.selectedSchema);
    }
  }

  onTypeSelect() {
    this.updateRowData(this.selectedType);
  }

  onSchemeSelect(scheme: NamedSchema) {
    this.selectedRefSchema = scheme.name;
    this.scrollToSelected();
  }

  updateRowData(selectedType: Type | string[] | undefined): void {
    this.resetFieldsForNewType(this.selectedCol, this.rowData);

    if (this.selectedCol?.type === 'array') {
      if (this.selectedCol.items) {
        if (Array.isArray(this.selectedCol.items)) {
          this.selectedCol.items.forEach(
            (item: SchemaObject) => (item.type = (selectedType as Type).name),
          );
        } else if (typeof this.selectedCol.items === 'object') {
          this.selectedCol.items.type = (selectedType as Type).name;
        }
      } else {
        this.selectedCol.items = {
          type: (selectedType as Type).name,
        };
        if ((selectedType as Type).name === 'array') {
          this.selectedCol.items.items = {};
        } else if ((selectedType as Type).name === 'object') {
          this.selectedCol.items.properties = {};
        } else if ((selectedType as Type).name === 'dictionary') {
          this.selectedCol.items.additionalProperties = {};
        }
      }
    } else if (this.selectedCol?.type === 'dictionary') {
      if (this.selectedCol.additionalProperties) {
        if (typeof this.selectedCol.additionalProperties === 'object') {
          this.selectedCol.additionalProperties.type = (
            selectedType as Type
          ).name;
        }
      } else {
        this.selectedCol.additionalProperties = {
          type: (selectedType as Type).name,
        };
      }
    } else {
      console.log(
        `Type '${this.selectedCol?.type}' is neither array nor dictionary, updating type directly.`,
      );
      this.selectedCol.type = (selectedType as Type).name;
    }
    // The reset replaced the object that this panel edits.
    this.selectedArrayItems =
      this.selectedCol.items ??
      this.selectedCol.additionalProperties ??
      this.selectedCol;
  }

  onMarkAsExample(index: number) {
    const value = this.enumValues[index];
    this.enumExample = this.enumExample === value ? null : value;

    this.onFieldChange('enumExample', this.enumExample || null);
  }

  onMarkAsDefault(index: number) {
    const value = this.enumValues[index];

    this.enumDefault = this.enumDefault === value ? null : value;
    this.onFieldChange('enumDefault', this.enumDefault || null);
  }

  resetFieldsForNewType(selectedCol: SchemaObject, rowData: SchemaRow) {
    this.minProperties = null;
    this.maxProperties = null;
    this.allowAdditionalProperties = true;
    this.deprecatedObject = false;
    this.isNullableObject = false;

    this.selectedStringFormat = undefined;
    this.selectedStringBehavior = undefined;
    this.defaultString = '';
    this.exampleString = '';
    this.stringPattern = '';
    this.stringMinLength = null;
    this.stringMaxLength = null;
    this.isStringDeprecated = false;
    this.isNullableString = false;

    this.selectedIntegerFormat = undefined;
    this.selectedIntegerBehavior = undefined;
    this.defaultInteger = '';
    this.exampleInteger = '';
    this.minimumInteger = null;
    this.maximumInteger = null;
    this.multipleOfInteger = null;
    this.exclusiveMinInteger = false;
    this.exclusiveMaxInteger = false;
    this.deprecatedInteger = false;
    this.isNullableInteger = false;

    this.selectedNumberFormat = undefined;
    this.selectedNumberBehavior = undefined;
    this.defaultNumber = '';
    this.exampleNumber = '';
    this.minimumNumber = null;
    this.maximumNumber = null;
    this.multipleOfNumber = null;
    this.exclusiveMinNumber = false;
    this.exclusiveMaxNumber = false;
    this.deprecatedNumber = false;
    this.isNullableNumber = false;

    this.selectedBooleanBehavior = undefined;
    this.defaultBoolean = undefined;
    this.deprecatedBoolean = false;
    this.isNullableBoolean = false;

    this.selectedEnumBehavior = undefined;
    this.deprecatedEnum = false;
    this.enumDefault = null;
    this.enumExample = null;
    this.enumValue = '';
    this.enumValues = [];
    this.showEnumInput = false;

    this.selectedArrayBehavior = undefined;
    this.minArrayItems = null;
    this.maxArrayItems = null;
    this.uniqueArrayItems = false;
    this.deprecatedArray = false;
    this.arrayItemsSub = null;
    this.isNullableArray = false;

    this.selectedDictionaryBehavior = undefined;
    this.minDictionaryProperties = null;
    this.maxDictionaryProperties = null;
    this.deprecatedDictionary = false;
    this.additionalPropertiesDisc = null;

    this.minItems = null;
    this.maxItems = null;
    this.uniqueItems = false;
    this.selectedCol.format = undefined;

    (['properties', 'additionalProperties', 'items'] as const).forEach(
      (key) => {
        if (selectedCol && selectedCol[key]) {
          delete selectedCol[key];
        } else {
          rowData.showAddButton = false;
        }
      },
    );

    //TODO: Only showAddButton when its object or item or dictionary has object
    if (selectedCol?.type === 'object') {
      selectedCol.properties = {};
      rowData.showAddButton = true;
    } else if (selectedCol?.type === 'array') {
      selectedCol.items = {};
      rowData.showAddButton = true;
    } else if (selectedCol?.type === 'dictionary') {
      selectedCol.additionalProperties = {};
      rowData.showAddButton = true;
    } else {
      rowData.showAddButton = false;
    }
    delete selectedCol.readOnly;
    delete selectedCol.writeOnly;
    delete selectedCol.example;
    delete selectedCol.default;
    delete selectedCol.format;
    delete selectedCol.multipleOf;
    delete selectedCol.maximum;
    delete selectedCol.minimum;
    delete selectedCol.maxItems;
    delete selectedCol.minItems;
    delete selectedCol.maxProperties;
    delete selectedCol.minProperties;
    delete selectedCol.deprecated;
    delete selectedCol.uniqueItems;
    delete selectedCol.exclusiveMinimum;
    delete selectedCol.exclusiveMaximum;
    delete selectedCol.items;
    delete selectedCol.additionalProperties;
    delete selectedCol.properties;
  }
}
