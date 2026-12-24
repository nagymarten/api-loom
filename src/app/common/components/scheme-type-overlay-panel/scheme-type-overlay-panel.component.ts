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
import { Inject, inject, NgZone } from '@angular/core';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { ChipModule } from 'primeng/chip';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TabsModule } from 'primeng/tabs';
import { MenuItem } from 'primeng/api';
import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { ScrollerModule } from 'primeng/scroller';
import { PanelModule } from 'primeng/panel';
import { ApiDataService } from '../../../services/api-data.service';
import { modelRefPrefix, modelsOf } from '../../utils/models';
import {
  allowsOtherProperties,
  allowsTypeList,
  clearKeys,
  clearTypeKeywords,
  isExclusive,
  isNullable,
  keepOneType,
  limitOf,
  nullKeywordOf,
  setEnumValues,
  setSchemaField,
} from '../../utils/schema-fields';
import { MultiSelectModule } from 'primeng/multiselect';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Popover, PopoverModule } from 'primeng/popover';
import { EnumOverlayPanelComponent } from '../enum-overlay-panel/enum-overlay-panel.component';
import { SubSchemeTypeComponent } from '../sub-scheme-type/sub-scheme-type.component';
import { ToggleSwitchModule } from 'primeng/toggleswitch';

interface Type {
  name: string;
}
import {
  ExtendedSwaggerSpec,
  SchemaObject,
  NamedSchema,
  SchemaRow,
} from '../../../models/swagger.types';

@Component({
  selector: 'app-scheme-type-overlay-panel',
  standalone: true,
  imports: [
    CommonModule,
    InputGroupModule,
    InputGroupAddonModule,
    ChipModule,
    InputTextModule,
    ButtonModule,
    TabsModule,
    SelectModule,
    FormsModule,
    TooltipModule,
    DividerModule,
    ScrollerModule,
    PanelModule,
    MultiSelectModule,
    TranslateModule,
    PopoverModule,
    EnumOverlayPanelComponent,
    SubSchemeTypeComponent,
    ToggleSwitchModule,
  ],
  templateUrl: './scheme-type-overlay-panel.component.html',
  styleUrl: './scheme-type-overlay-panel.component.css',
})
export class SchemeTypeOverlayPanelComponent implements OnInit {
  @Input() rowData!: SchemaRow;
  @Input() selectedCol!: SchemaObject;
  @Input() apiSchemas!: NamedSchema[];
  @Input() selectedSchema!: SchemaObject;
  @Input() selectedSchemaName!: string;

  @ViewChild('op') op!: Popover;
  @ViewChild('scroller') scroller!: ElementRef;
  popoverTrigger!: ElementRef;

  @Output() schemaUpdated = new EventEmitter<SchemaObject>();

  responseExamples: MenuItem[] = [];
  activeItem!: MenuItem;
  activeTabIndex = 0;

  multiselectMenu: MenuItem[] = [
    { label: 'Object' },
    { label: 'Array' },
    { label: 'Integer' },
    { label: 'Number' },
    { label: 'String' },
    { label: 'Boolean' },
    { label: 'Common' },
  ];

  activeMultiselectItem!: MenuItem;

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
  multiselectTypes: Type[] = [
    { name: 'object' },
    { name: 'array' },
    { name: 'integer' },
    { name: 'number' },
    { name: 'string' },
    { name: 'boolean' },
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
  isMultiselect = false;
  isMultiselectAndMoreThanOne = true;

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
  private enumReplacesType = false;

  //Array
  selectedArrayBehavior: Type | undefined;
  minArrayItems: number | null = null;
  maxArrayItems: number | null = null;
  uniqueArrayItems = false;
  deprecatedArray = false;
  arrayItems: SchemaObject | false | null = null;
  isNullableArray = false;

  //Dictionary
  selectedDictionaryBehavior: Type | undefined;
  minDictionaryProperties: number | null = null;
  maxDictionaryProperties: number | null = null;
  deprecatedDictionary = false;
  additionalPropertiesDisc: SchemaObject | null | undefined = null;

  minItems: number | null = null;
  maxItems: number | null = null;
  uniqueItems = false;
  selectedRef: SchemaObject | undefined;
  filteredSchemas: NamedSchema[] = [];
  searchQuery = '';
  selectedMultipleTypes: Type[] = [];
  temporaryMultiSelectMenu: MenuItem[] = [];

  //Multiselect
  //TODO: Multislect not working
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
  selectedLanguage = 'en';
  activeMultiselectTabIndex: string | number | undefined;

  private zone = inject(NgZone);

  constructor(
    private apiDataService: ApiDataService,
    @Inject(TranslateService) private translate: TranslateService,
  ) {
    const savedLang = localStorage.getItem('language') || 'en';
    this.selectedLanguage = savedLang;
    this.translate.setDefaultLang(savedLang);
    this.translate.use(savedLang);
  }

  get severalTypes(): boolean {
    return allowsTypeList(this.apiDataService.getSelectedSwaggerSpecValue());
  }

  /** What the picker of one type shows for a list of types. */
  get listedTypes(): string {
    return this.selectedMultipleTypes.map(({ name }) => name).join(' or ');
  }

  ngOnInit() {
    this.filteredSchemas = [...this.apiSchemas];
  }

  toggleEnumInput() {
    this.showEnumInput = !this.showEnumInput;
  }

  addEnumValue() {
    this.enumValues.push('');
  }

  removeEnumValue(index: number) {
    this.enumValues.splice(index, 1);

    if (this.enumValues.length === 0 && this.selectedCol.enum) {
      this.selectedType = undefined;
      delete this.selectedCol.type;
    }

    this.onEnumValuesChange();
  }

  onEnumValuesChange() {
    const replaced = setEnumValues(
      this.selectedCol,
      this.enumValues,
      this.enumReplacesType,
    );
    if (replaced) {
      this.enumReplacesType = false;
      this.enumDefault = null;
      this.enumExample = null;
    }
    this.updateSwaggerSpec();
  }

  clearEnumValues() {
    this.enumValues = [];
    this.showEnumInput = false;
  }

  setActiveTabBasedOnSelection(selectedCol: SchemaObject) {
    const tabMapping: Record<string, number> = {
      type: 0,
      components: 1,
      combineSchemas: 2,
    };

    if (!selectedCol) {
      console.warn("⚠️ No selectedCol found. Defaulting to 'type' tab.");
      this.activeTabIndex = tabMapping['type'];
      return;
    }

    try {
      if (selectedCol.$ref) {
        this.activeTabIndex = tabMapping['components'];
      } else if (selectedCol.allOf || selectedCol.anyOf || selectedCol.oneOf) {
        this.activeTabIndex = tabMapping['combineSchemas'];
      } else {
        this.activeTabIndex = tabMapping['type'];
      }
    } catch {
      this.activeTabIndex = tabMapping['type']; // Fallback to default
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

  // TODO: make selected theme change in the swagger when multiple types are selected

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
              selectedType.name === menuItem.label.toLowerCase(),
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
          (selectedType) => selectedType.name === 'integer',
        )
      ) {
        this.multipleFormats.push(...this.intFormats);
      }

      if (
        this.selectedMultipleTypes.some(
          (selectedType) => selectedType.name === 'number',
        )
      ) {
        this.multipleFormats.push(...this.numberFormats);
      }

      if (
        this.selectedMultipleTypes.some(
          (selectedType) => selectedType.name === 'string',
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

  onMultislectChange() {
    this.selectedMultipleTypes = [];

    if (this.isMultiselect && this.selectedMultipleTypes.length === 1) {
      this.selectedType = this.selectedMultipleTypes[0];
    } else if (this.selectedType) {
      this.selectedMultipleTypes.push(this.selectedType);
    }
  }

  toggleOverlay(event: Event, rowData: SchemaRow, selectedCol: SchemaObject) {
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

    const extractSchemaName = (value: string): string => {
      const trimmedValue = value.trim();
      const schemaName = trimmedValue.split('/').pop();
      return schemaName || '';
    };

    this.resetRowSelection();

    if (!selectedCol.$ref) {
      if (Array.isArray(selectedCol?.type)) {
        const filteredTypes = selectedCol.type.filter(
          (type: string | null) => type !== null && type !== 'null',
        );

        if (filteredTypes.length >= 2) {
          this.isMultiselect = true;
          this.isMultiselectAndMoreThanOne = true;

          this.selectedMultipleTypes = filteredTypes.map((type: string) => ({
            name: type.toLowerCase(),
          }));

          this.temporaryMultiSelectMenu = this.multiselectMenu.filter(
            (menuItem) =>
              menuItem.label !== 'Boolean' &&
              this.selectedMultipleTypes.some(
                (selectedType) =>
                  menuItem.label &&
                  selectedType.name === menuItem.label.toLowerCase(),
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
              (selectedType) => selectedType.name === 'integer',
            )
          ) {
            this.multipleFormats.push(...this.intFormats);
          }

          if (
            this.selectedMultipleTypes.some(
              (selectedType) => selectedType.name === 'number',
            )
          ) {
            this.multipleFormats.push(...this.numberFormats);
          }

          if (
            this.selectedMultipleTypes.some(
              (selectedType) => selectedType.name === 'string',
            )
          ) {
            this.multipleFormats.push(...this.stringFormats);
          }
        } else {
          const cleanedValue = cleanString(rowData.type!);
          const rootType = extractRootType(cleanedValue);
          const originalType = { name: rootType.toLowerCase() };
          this.selectedType = originalType;
          this.selectedRef = selectedCol;
        }
      } else if (selectedCol.allOf || selectedCol.anyOf || selectedCol.oneOf) {
        if (selectedCol.allOf) {
          this.selectedType = { name: 'allOf' };
        } else if (selectedCol.anyOf) {
          this.selectedType = { name: 'anyOf' };
        } else if (selectedCol.oneOf) {
          this.selectedType = { name: 'oneOf' };
        }
      } else if (selectedCol.enum) {
        this.selectedType = { name: 'enum' };
      } else {
        if (selectedCol.additionalProperties) {
          this.selectedType = { name: 'dictionary' };
        } else {
          console.log('selectedCol.type', selectedCol);
          this.selectedType = {
            name: ((selectedCol.type as string) ?? '').toLowerCase(),
          };
        }
      }
    } else {
      this.selectedRef = selectedCol;
      this.selectedType = { name: extractSchemaName(selectedCol.$ref) };
    }

    // console.log('selected type', this.selectedType);
    // console.log('Selected column in overlay:', selectedCol);
    // console.log('Selected row in overlay:', rowData);

    this.loadFields(selectedCol);
    this.checkAndInitializeSelectedType();
    this.setActiveTabBasedOnSelection(selectedCol);
    this.op.toggle(event as MouseEvent);

    setTimeout(() => {
      this.op.align();
      this.scrollToSelected();
    }, 0);
  }

  private loadFields(selectedCol: SchemaObject): void {
    // A one-type list loads like the type itself: a blur on an unloaded field deletes it.
    const type =
      Array.isArray(selectedCol.type) && selectedCol.type.length === 1
        ? selectedCol.type[0]
        : selectedCol.type;

    const types = [selectedCol.type].flat();
    const nullable = this.isNullable(selectedCol);
    if (types.includes('object') || selectedCol.properties) {
      this.minProperties = selectedCol.minProperties ?? null;
      this.maxProperties = selectedCol.maxProperties ?? null;
      this.allowAdditionalProperties = allowsOtherProperties(selectedCol);
      this.deprecated = selectedCol.deprecated || false;
      this.isNullableObject = nullable;
    }
    if (type === 'string') {
      this.selectedStringFormat = {
        name: (selectedCol.format || null) as string,
      };
      if (selectedCol.writeOnly) {
        this.selectedStringBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedStringBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedStringBehavior = { name: 'Read/Write' };
      }
      this.defaultString = (selectedCol.default as string) ?? '';
      this.exampleString = (selectedCol.example as string) ?? '';
      this.stringPattern = selectedCol.pattern || '';
      this.stringMinLength = selectedCol.minLength ?? null;
      this.stringMaxLength = selectedCol.maxLength ?? null;
      this.isStringDeprecated = selectedCol.deprecated || false;
      this.isNullableString = nullable;
    } else if (
      Array.isArray(selectedCol.type) &&
      selectedCol.type.includes('string') &&
      selectedCol.type.includes('null')
    ) {
      this.selectedStringFormat = {
        name: (selectedCol.format || null) as string,
      };
      if (selectedCol.writeOnly) {
        this.selectedStringBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedStringBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedStringBehavior = { name: 'Read/Write' };
      }
      this.defaultString = (selectedCol.default as string) ?? '';
      this.exampleString = (selectedCol.example as string) ?? '';
      this.stringPattern = selectedCol.pattern || '';
      this.stringMinLength = selectedCol.minLength ?? null;
      this.stringMaxLength = selectedCol.maxLength ?? null;
      this.isStringDeprecated = selectedCol.deprecated || false;
      this.isNullableString = true;
    }

    if (type === 'integer') {
      this.selectedIntegerFormat = {
        name: (selectedCol.format || null) as string,
      };
      if (selectedCol.writeOnly) {
        this.selectedIntegerBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedIntegerBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedIntegerBehavior = { name: 'Read/Write' };
      }
      this.defaultInteger = (selectedCol.default as string) ?? '';
      this.exampleInteger = (selectedCol.example as string) ?? '';
      this.minimumInteger = limitOf(selectedCol, 'minimum');
      this.maximumInteger = limitOf(selectedCol, 'maximum');
      this.multipleOfInteger = selectedCol.multipleOf ?? null;
      this.exclusiveMinInteger = isExclusive(selectedCol.exclusiveMinimum);
      this.exclusiveMaxInteger = isExclusive(selectedCol.exclusiveMaximum);
      this.deprecatedInteger = selectedCol.deprecated || false;
      this.isNullableInteger = nullable;
    } else if (
      Array.isArray(selectedCol.type) &&
      selectedCol.type.includes('integer') &&
      selectedCol.type.includes('null')
    ) {
      this.selectedIntegerFormat = {
        name: (selectedCol.format || null) as string,
      };
      if (selectedCol.writeOnly) {
        this.selectedIntegerBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedIntegerBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedIntegerBehavior = { name: 'Read/Write' };
      }
      this.defaultInteger = (selectedCol.default as string) ?? '';
      this.exampleInteger = (selectedCol.example as string) ?? '';
      this.minimumInteger = limitOf(selectedCol, 'minimum');
      this.maximumInteger = limitOf(selectedCol, 'maximum');
      this.multipleOfInteger = selectedCol.multipleOf ?? null;
      this.deprecatedInteger = selectedCol.deprecated || false;
      this.exclusiveMinInteger = isExclusive(selectedCol.exclusiveMinimum);
      this.exclusiveMaxInteger = isExclusive(selectedCol.exclusiveMaximum);
      this.isNullableInteger = true;
    }

    if (type === 'number') {
      this.selectedNumberFormat = {
        name: (selectedCol.format || null) as string,
      };
      if (selectedCol.writeOnly) {
        this.selectedNumberBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedNumberBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedNumberBehavior = { name: 'Read/Write' };
      }
      this.defaultNumber = (selectedCol.default as string) ?? '';
      this.exampleNumber = (selectedCol.example as string) ?? '';
      this.minimumNumber = limitOf(selectedCol, 'minimum');
      this.maximumNumber = limitOf(selectedCol, 'maximum');
      this.multipleOfNumber = selectedCol.multipleOf ?? null;
      this.exclusiveMinNumber = isExclusive(selectedCol.exclusiveMinimum);
      this.exclusiveMaxNumber = isExclusive(selectedCol.exclusiveMaximum);
      this.deprecatedNumber = selectedCol.deprecated || false;
      this.isNullableNumber = nullable;
    } else if (
      Array.isArray(selectedCol.type) &&
      selectedCol.type.includes('number') &&
      selectedCol.type.includes('null')
    ) {
      this.selectedNumberFormat = {
        name: (selectedCol.format || null) as string,
      };
      if (selectedCol.writeOnly) {
        this.selectedNumberBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedNumberBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedNumberBehavior = { name: 'Read/Write' };
      }
      this.defaultNumber = (selectedCol.default as string) ?? '';
      this.exampleNumber = (selectedCol.example as string) ?? '';
      this.minimumNumber = limitOf(selectedCol, 'minimum');
      this.maximumNumber = limitOf(selectedCol, 'maximum');
      this.multipleOfNumber = selectedCol.multipleOf ?? null;
      this.deprecatedNumber = selectedCol.deprecated || false;
      this.exclusiveMinNumber = isExclusive(selectedCol.exclusiveMinimum);
      this.exclusiveMaxNumber = isExclusive(selectedCol.exclusiveMaximum);
      this.isNullableNumber = true;
    }
    if (type === 'boolean') {
      if (selectedCol.writeOnly) {
        this.selectedBooleanBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedBooleanBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedBooleanBehavior = { name: 'Read/Write' };
      }

      if (selectedCol.default) {
        this.defaultBoolean = { name: 'true' };
      } else if (!selectedCol.default) {
        this.defaultBoolean = { name: 'false' };
      } else {
        this.defaultBoolean = { name: '' };
      }

      this.deprecatedBoolean = selectedCol.deprecated || false;
      this.isNullableBoolean = nullable;
    } else if (
      Array.isArray(selectedCol.type) &&
      selectedCol.type.includes('boolean') &&
      selectedCol.type.includes('null')
    ) {
      if (selectedCol.writeOnly) {
        this.selectedBooleanBehavior = { name: 'WriteOnly' };
      } else if (selectedCol.readOnly) {
        this.selectedBooleanBehavior = { name: 'ReadOnly' };
      } else {
        this.selectedBooleanBehavior = { name: 'Read/Write' };
      }

      if (selectedCol.default) {
        this.defaultBoolean = { name: 'true' };
      } else if (!selectedCol.default) {
        this.defaultBoolean = { name: 'false' };
      } else {
        this.defaultBoolean = { name: '' };
      }

      this.deprecatedBoolean = selectedCol.deprecated || false;
      this.isNullableBoolean = true;
    }

    // Set for every property: this panel is shared by all rows.
    this.loadMultiselectFields(selectedCol);
    this.enumValues = [...(selectedCol.enum ?? [])];
    this.enumReplacesType = false;
    if (selectedCol.writeOnly) {
      this.selectedEnumBehavior = { name: 'WriteOnly' };
    } else if (selectedCol.readOnly) {
      this.selectedEnumBehavior = { name: 'ReadOnly' };
    } else {
      this.selectedEnumBehavior = { name: 'Read/Write' };
    }
    this.enumDefault = selectedCol.enum
      ? ((selectedCol.default as string) ?? '')
      : null;
    this.enumExample = selectedCol.enum
      ? ((selectedCol.example as string) ?? '')
      : null;
    this.deprecatedEnum = selectedCol.deprecated || false;
    if (type === 'array') {
      const arrayValue = selectedCol;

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
      this.arrayItems = arrayValue.items || false;

      this.isNullableArray = nullable;
    } else if (
      Array.isArray(selectedCol.type) &&
      selectedCol.type.includes('array') &&
      selectedCol.type.includes('null')
    ) {
      const arrayValue = selectedCol;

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
      this.arrayItems = arrayValue.items || false;

      this.isNullableArray = true;
    } else if (
      Array.isArray(selectedCol.type) &&
      selectedCol.type.includes('array') &&
      selectedCol.items
    ) {
      //TODO: handle multiselect array
      const arrayValue = selectedCol;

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
      this.arrayItems = arrayValue.items || false;

      this.isNullableArray = true;
    }
    if (selectedCol.additionalProperties) {
      const dictionaryValue = selectedCol;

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

  private resetRowSelection(): void {
    this.selectedType = undefined;
    this.selectedRef = undefined;
    this.selectedRefSchema = '';
    this.selectedCombineType = undefined;
    this.isMultiselect = false;
    this.isMultiselectAndMoreThanOne = false;
    this.selectedMultipleTypes = [];
    this.temporaryMultiSelectMenu = [];
    this.multipleFormats = [];
  }

  private isNullable(schema: SchemaObject): boolean {
    const spec = this.apiDataService.getSelectedSwaggerSpecValue();
    return isNullable(schema, nullKeywordOf(spec));
  }

  private loadMultiselectFields(schema: SchemaObject): void {
    this.minimumMultiselect = limitOf(schema, 'minimum');
    this.maximumMultiselect = limitOf(schema, 'maximum');
    this.exclusiveMinMultiselect = isExclusive(schema.exclusiveMinimum);
    this.exclusiveMaxMultiselect = isExclusive(schema.exclusiveMaximum);
    this.deprecatedMultiselect = schema.deprecated || false;
    this.stringMultiselectPattern = schema.pattern || '';
    this.stringMultiselectMinLength = schema.minLength ?? null;
    this.stringMultiselectMaxLength = schema.maxLength ?? null;

    if (schema.writeOnly) {
      this.selectedMultiselectBehavior = { name: 'WriteOnly' };
    } else if (schema.readOnly) {
      this.selectedMultiselectBehavior = { name: 'ReadOnly' };
    } else {
      this.selectedMultiselectBehavior = { name: 'Read/Write' };
    }

    this.minMultiselectArrayItems = schema.minItems ?? null;
    this.maxMultiselectArrayItems = schema.maxItems ?? null;
    this.uniqueMultiselectArrayItems = schema.uniqueItems || false;
    this.minMultiselectProperties = schema.minProperties ?? null;
    this.maxMultiselectProperties = schema.maxProperties ?? null;
    this.allowMultiselectAdditionalProperties = allowsOtherProperties(schema);
    this.multipleOfMultiselect = schema.multipleOf ?? null;
    this.exampleMultiselect = (schema.example as string) ?? '';
    this.defaultMultiselect = (schema.default as string) ?? '';
    this.selectedMultipleFormat = {
      name: (schema.format || null) as string,
    };
    this.isNullableMultiselect = this.isNullable(schema);
  }

  async checkAndInitializeSelectedType() {
    const translatedType = await this.translate
      .get('SCHEME_OVERLAY.TYPE')
      .toPromise();
    const translatedComponents = await this.translate
      .get('SCHEME_OVERLAY.COMPONENTS')
      .toPromise();
    const translatedCombineSchemas = await this.translate
      .get('SCHEME_OVERLAY.COMBINE_SCHEMAS')
      .toPromise();

    this.responseExamples = [
      { key: 'type', label: translatedType, icon: 'pi pi-fw pi-tag' },
      {
        key: 'components',
        label: translatedComponents,
        icon: 'pi pi-fw pi-cog',
      },
      {
        key: 'combineSchemas',
        label: translatedCombineSchemas,
        icon: 'pi pi-fw pi-th-large',
      },
    ];

    if (!this.selectedType || !this.selectedMultipleTypes) {
      this.activeItem =
        this.responseExamples.find((item) => item['key'] === 'type') ||
        this.responseExamples[0];
      this.activeMultiselectItem = this.temporaryMultiSelectMenu[0];
      this.isMultiselect = true;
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
      this.activeItem =
        this.responseExamples.find(
          (item) => item['key'] === 'combineSchemas',
        ) || this.responseExamples[2];
      this.handleSpecialType(selectedTypeName);
    } else if (isSpecialType) {
      this.activeItem =
        this.responseExamples.find((item) => item['key'] === 'type') ||
        this.responseExamples[0];
      this.selectedType.name = selectedTypeName;
    } else if (isInReferences) {
      const matchedSchema = this.apiSchemas.find(
        (schema: { name: string }) => schema.name === selectedTypeName,
      );
      if (matchedSchema) {
        this.selectedRefSchema = selectedTypeName;
        this.initializeFromSchema(matchedSchema as unknown as SchemaObject);
        this.activeItem =
          this.responseExamples.find((item) => item['key'] === 'components') ||
          this.responseExamples[1];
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
    if (!this.selectedCol) return;

    const spec = this.apiDataService.getSelectedSwaggerSpecValue();
    const numericExclusive = String(spec?.openapi).startsWith('3.1');
    if (
      setSchemaField(
        this.selectedCol,
        field,
        value,
        this,
        numericExclusive,
        nullKeywordOf(spec),
      )
    ) {
      this.updateSwaggerSpec();
    }
  }

  getTabIndex(label: string): number {
    const index = this.temporaryMultiSelectMenu.findIndex(
      (tab) => tab.label === label,
    );
    return index === -1 ? 9999 : index;
  }

  updateSwaggerSpec(): void {
    this.apiDataService.getSwaggerSpec().subscribe(
      (swaggerSpec: ExtendedSwaggerSpec | null) => {
        if (swaggerSpec) {
          const models = modelsOf(swaggerSpec);
          if (models && this.selectedSchemaName) {
            models[this.selectedSchemaName] = this.selectedSchema;
          }
          this.apiDataService.saveSwaggerSpecToStorage(swaggerSpec!);
        }
      },
      (error: unknown) => {
        console.error('Error fetching Swagger spec:', error);
      },
    );
  }

  // PrimeNG emits onHide outside the zone, so the page would keep showing and editing old objects.
  onOverlayHide(): void {
    if (this.selectedSchema) {
      this.zone.run(() => this.schemaUpdated.emit(this.selectedSchema));
    }
  }

  onTypeSelect() {
    // `enum` is written with its first value: an empty list allows nothing.
    this.enumReplacesType =
      this.selectedType?.name === 'enum' && !this.selectedCol.enum;
    if (!this.selectedType) return;

    if (!this.severalTypes) {
      this.isMultiselect = false;
      this.selectedMultipleTypes = [];
      if (keepOneType(this.selectedCol, this.selectedType.name)) {
        this.loadFields(this.selectedCol);
        return;
      }
    }
    if (this.selectedType.name === 'enum') return;

    this.selectedCol.enum = undefined;
    this.updateRowData(this.selectedType.name);
  }

  onSchemeSelect(scheme: NamedSchema) {
    this.selectedRefSchema = scheme.name;
    // console.log('Selected scheme in overlay:', scheme);
    // console.log('Selected selectedRef:', this.selectedRef);
    // console.log('Selected selectedRefSchema:', this.selectedSchema);
    // console.log('Selected selectedRowData:', this.selectedCol);

    const ref =
      modelRefPrefix(this.apiDataService.getSelectedSwaggerSpecValue()) +
      this.selectedRefSchema;

    if (this.selectedRef && typeof this.selectedRef.$ref === 'string') {
      this.selectedRef.$ref = this.selectedRef.$ref.replace(
        /#\/(components\/schemas|definitions)\/[^/]+/,
        ref,
      );
    } else if (scheme && !this.selectedCol.$ref) {
      delete this.selectedCol.type;
      clearTypeKeywords(this.selectedCol);
      this.selectedCol.$ref = ref;
    } else {
      console.warn(
        '`selectedRef` is not in the expected format or does not have a $ref property:',
        this.selectedRef,
      );
    }

    this.scrollToSelected();
  }

  onCombineTypeChange() {
    if (this.selectedCombineType) {
      this.selectedCol.combineType = this.selectedCombineType.name;

      this.resetFieldsForCombineType(this.selectedCol, this.rowData);
    } else {
      console.warn('No combine type selected.');
    }
  }

  resetFieldsForCombineType(
    selectedCol: SchemaObject,
    rowData: SchemaRow,
  ): void {
    const combineKeys = ['allOf', 'anyOf', 'oneOf'] as const;
    combineKeys.forEach((key) => {
      if (selectedCol[key]) {
        delete selectedCol[key];
      }
    });

    if (selectedCol.type) {
      delete selectedCol.type;
    }

    const resetKeys = [
      'combineType',
      'properties',
      'items',
      'additionalProperties',
      'description',
      'nullable',
      'x-nullable',
    ] as const;
    resetKeys.forEach((key) => {
      if (selectedCol[key]) {
        delete selectedCol[key];
      }
    });

    if (this.selectedCombineType?.name === 'AND') {
      selectedCol.allOf = [];
      rowData.showAddButton = true;
    } else if (this.selectedCombineType?.name === 'OR') {
      selectedCol.anyOf = [];
      rowData.showAddButton = true;
    } else if (this.selectedCombineType?.name === 'XOR') {
      selectedCol.oneOf = [];
      rowData.showAddButton = true;
    }
  }

  updateRowData(selectedType: string | string[]) {
    this.selectedCol.type = selectedType;
    this.resetFieldsForNewType(this.selectedCol, this.rowData);
    this.loadMultiselectFields(this.selectedCol);
  }

  onMarkAsExample(index: number) {
    const value = this.enumValues[index];
    this.enumExample = this.enumExample === value ? null : value;

    this.onFieldChange('enumExample', this.enumExample);
  }

  onMarkAsDefault(index: number) {
    const value = this.enumValues[index];
    this.enumDefault = this.enumDefault === value ? null : value;
    this.onFieldChange('enumDefault', this.enumDefault);
  }

  resetFieldsForNewType(selectedCol: SchemaObject, rowData: SchemaRow): void {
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
    this.arrayItems = null;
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

    clearTypeKeywords(selectedCol);
    clearKeys(selectedCol, ['$ref', 'readOnly', 'writeOnly', 'deprecated']);

    if (selectedCol?.type === 'object' && !selectedCol.properties) {
      selectedCol.properties = {};
      rowData.showAddButton = true;
    } else if (selectedCol?.type === 'array' && !selectedCol.items) {
      selectedCol.items = {};
      rowData.showAddButton = true;
    } else if (
      selectedCol?.type === 'dictionary' &&
      !selectedCol.additionalProperties
    ) {
      selectedCol.additionalProperties = {};
      rowData.showAddButton = true;
      selectedCol.type = 'object';
    } else {
      rowData.showAddButton = false;
    }
    // console.log('Final rowData:', rowData);
  }

  trackByIndex(index: number): number {
    return index;
  }
}
