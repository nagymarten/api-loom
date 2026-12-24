import {
  ExtendedSwaggerSpec,
  NamedOption,
  SchemaObject,
} from '../../models/swagger.types';

type Limit = 'minimum' | 'maximum';

/** The keyword that allows null; `type` stands for `null` in a list of types. */
export type NullKeyword = 'type' | 'nullable' | 'x-nullable';

const EXCLUSIVE = {
  minimum: 'exclusiveMinimum',
  maximum: 'exclusiveMaximum',
} as const;

const COUNTS: Record<string, string> = {
  minProperties: 'minProperties',
  maxProperties: 'maxProperties',
  minDictionaryProperties: 'minProperties',
  maxDictionaryProperties: 'maxProperties',
  minMultiselectProperties: 'minProperties',
  maxMultiselectProperties: 'maxProperties',
  minArrayItems: 'minItems',
  maxArrayItems: 'maxItems',
  minMultiselectArrayItems: 'minItems',
  maxMultiselectArrayItems: 'maxItems',
  stringMinLength: 'minLength',
  stringMaxLength: 'maxLength',
  stringMultiselectMinLength: 'minLength',
  stringMultiselectMaxLength: 'maxLength',
};

const STRING_KEYWORDS = ['pattern', 'minLength', 'maxLength'] as const;

const TYPE_KEYWORDS = [
  'nullable',
  'x-nullable',
  'example',
  'default',
  'format',
  'enum',
  'multipleOf',
  'maximum',
  'minimum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'maxItems',
  'minItems',
  'uniqueItems',
  'items',
  'maxProperties',
  'minProperties',
  'additionalProperties',
  'properties',
  'required',
  'allOf',
  'anyOf',
  'oneOf',
] as const;

const COMBINE_KEYWORDS = ['allOf', 'anyOf', 'oneOf'] as const;

const NUMBER_KEYWORDS = [
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
] as const;

const KEYWORDS_OF: Record<string, readonly (keyof SchemaObject)[]> = {
  object: [
    'properties',
    'required',
    'additionalProperties',
    'minProperties',
    'maxProperties',
  ],
  array: ['items', 'minItems', 'maxItems', 'uniqueItems'],
  number: NUMBER_KEYWORDS,
  integer: NUMBER_KEYWORDS,
  string: STRING_KEYWORDS,
  null: ['nullable', 'x-nullable'],
  combined: COMBINE_KEYWORDS,
};

/** What describes a schema as a whole, so it stays outside when the rest becomes a member. */
const OUTER_KEYWORDS = [
  'title',
  'description',
  'deprecated',
  'readOnly',
  'writeOnly',
  'externalDocs',
  'xml',
  'discriminator',
  '$id',
  '$schema',
  '$anchor',
  '$defs',
  '$comment',
];

export type CombineKeyword = (typeof COMBINE_KEYWORDS)[number];

const nameOf = (value: unknown): unknown =>
  value instanceof Object ? (value as NamedOption).name : value;

const isEmpty = (value: unknown): boolean =>
  value === undefined || value === null || value === '';

export function isExclusive(limit: unknown): boolean {
  return limit === true || typeof limit === 'number';
}

export function clearKeys(
  schema: SchemaObject,
  keys: readonly (keyof SchemaObject)[],
): void {
  keys.forEach((key) => delete schema[key]);
}

/** The types without `null`. */
export function typesOf(schema: SchemaObject | undefined): string[] {
  return [schema?.type ?? []].flat().filter((type) => type !== 'null');
}

/** Removes the keywords of a former type, except those of the types in `kept`. */
export function clearTypeKeywords(
  schema: SchemaObject,
  kept: readonly string[] = typesOf(schema).filter((type) => type === 'string'),
): void {
  const keep = new Set(kept.flatMap((type) => KEYWORDS_OF[type] ?? []));
  clearKeys(
    schema,
    [...TYPE_KEYWORDS, ...STRING_KEYWORDS].filter((key) => !keep.has(key)),
  );
}

/** Writes the types of a multi-select. `null` stays, and so do the keywords of every type that is still listed. */
export function setTypeList(
  schema: SchemaObject,
  names: readonly string[],
): void {
  const former = typesOf(schema);
  const replaces =
    !former.length &&
    (!!schema.$ref || COMBINE_KEYWORDS.some((key) => schema[key]));
  const onlyAdds = !replaces && former.every((type) => names.includes(type));
  const types = [...names];
  if (types.length && [schema.type].flat().includes('null')) types.push('null');

  if (replaces) delete schema.$ref;
  if (types.length) schema.type = types.length === 1 ? types[0] : types;
  else delete schema.type;
  if (!onlyAdds) {
    clearTypeKeywords(schema, [
      ...names,
      'null',
      ...(replaces ? [] : ['combined']),
    ]);
  }
}

const staysOutside = (key: string): boolean =>
  OUTER_KEYWORDS.includes(key) ||
  (key.startsWith('x-') && key !== 'x-nullable');

/** Moves the members to `keyword`. A plain type or reference becomes the first member. False when nothing changed. */
export function combineWith(
  schema: SchemaObject,
  keyword: CombineKeyword,
): boolean {
  if (schema[keyword] && !schema.$ref) return false;

  const former = schema[keyword]
    ? keyword
    : COMBINE_KEYWORDS.find((key) => schema[key]);
  const members = former ? schema[former]! : [];
  if (former) delete schema[former];

  const keys = Object.keys(schema) as (keyof SchemaObject)[];
  const moved = schema.$ref
    ? (['$ref'] as const)
    : former
      ? []
      : keys.filter((key) => !staysOutside(key) && schema[key] !== undefined);
  const member = Object.fromEntries(
    moved.map((key) => [key, schema[key]]),
  ) as SchemaObject;
  clearKeys(schema, moved);
  schema[keyword] = moved.length ? [member, ...members] : members;
  return true;
}

/** Takes the only member of a combined schema out of its list when it has the type `name`. False when nothing changed. */
export function unpackMember(schema: SchemaObject, name: string): boolean {
  const keyword = COMBINE_KEYWORDS.find((key) => schema[key]);
  const [member, ...others] = (keyword && schema[keyword]) || [];
  if (!keyword || !member || others.length || member.$ref || schema.$ref) {
    return false;
  }

  const types = typesOf(member);
  const isOwnType =
    name === 'enum'
      ? !!member.enum
      : types.length === 1 &&
        types[0] === (name === 'dictionary' ? 'object' : name) &&
        (name !== 'dictionary' || !!member.additionalProperties);
  const outer = Object.keys(schema).filter((key) => key !== keyword);
  const clashes = outer.some((key) => !staysOutside(key) && key in member);
  if (!isOwnType || clashes) return false;

  delete schema[keyword];
  Object.assign(schema, { ...member, ...schema });
  return true;
}

/** Writes the non-empty values as `enum`. With `replaceType`, returns true once one removed the former type. */
export function setEnumValues(
  schema: SchemaObject,
  values: readonly string[],
  replaceType: boolean,
): boolean {
  const filled = values.filter((value) => value !== '');
  const replaced = replaceType && filled.length > 0;
  if (replaced) {
    delete schema.type;
    clearTypeKeywords(schema);
    delete schema.$ref;
  }
  const next = filled.map((value) => typed(schema, value)) as string[];
  if (next.length) schema.enum = next;
  else delete schema.enum;
  return replaced;
}

/** The limit, also when OpenAPI 3.1 holds it in the exclusive keyword. */
export function limitOf(schema: SchemaObject, limit: Limit): number | null {
  const exclusive = schema[EXCLUSIVE[limit]];
  return typeof exclusive === 'number' ? exclusive : (schema[limit] ?? null);
}

/** Swagger 2.0 has no keyword for null, so its common extension is used. */
export function nullKeywordOf(spec: ExtendedSwaggerSpec | null): NullKeyword {
  if (spec?.swagger) return 'x-nullable';
  // An unquoted 3.0 is parsed as the number 3.
  return /^3(\.0|$)/.test(String(spec?.openapi)) ? 'nullable' : 'type';
}

/** OpenAPI 3.0 allows only one type. Swagger 2.0 takes `type` from JSON Schema, which allows a list. */
export function allowsTypeList(spec: ExtendedSwaggerSpec | null): boolean {
  return nullKeywordOf(spec) !== 'nullable';
}

/** Writes one type of a list as the 3.0 `type` and keeps every other keyword. False when it is in no such list. */
export function keepOneType(schema: SchemaObject, type: string): boolean {
  const types = [schema.type ?? []].flat();
  const isListed = types.includes(type);
  if (!isListed || types.filter((t) => t !== 'null').length < 2) return false;

  schema.type = type;
  if (types.includes('null')) schema.nullable = true;
  if (type === 'array') schema.items ??= {};
  return true;
}

export function isNullable(
  schema: SchemaObject,
  nullKeyword: NullKeyword,
): boolean {
  return (
    [schema.type].flat().includes('null') ||
    (schema as Record<string, unknown>)[nullKeyword] === true
  );
}

/** The type as OpenAPI 3.1 writes it: a nullable one is a list with `null`. */
export function typeWithNull(
  schema: SchemaObject,
  nullKeyword: NullKeyword,
): string | string[] | undefined {
  const types = [schema.type ?? []].flat();
  return !types.length ||
    types.includes('null') ||
    !isNullable(schema, nullKeyword)
    ? schema.type
    : [...types, 'null'];
}

/** Such a schema is kept: the switch for additional properties has only on and off. */
export function hasAdditionalSchema(schema: SchemaObject | undefined): boolean {
  const additional: unknown = schema?.additionalProperties;
  return typeof additional === 'object' && additional !== null;
}

export function allowsOtherProperties(schema: SchemaObject): boolean {
  return (schema.additionalProperties as unknown) !== false;
}

/**
 * Writes a field of the type popover (`form`) to its own keyword. An empty value removes the keyword.
 * Returns whether the schema changed.
 */
export function setSchemaField(
  schema: SchemaObject,
  field: string,
  value: unknown,
  form: object,
  numericExclusive: boolean,
  nullKeyword: NullKeyword,
): boolean {
  const target = schema as Record<string, unknown>;
  const write = (key: string, next: unknown): boolean => {
    // What an input shows is text, so an untouched 0 or object must not be written back.
    if (String(target[key] ?? '') === String(next ?? '')) return false;
    if (isEmpty(next)) delete target[key];
    else target[key] = next;
    return true;
  };
  const writeLimit = (limit: Limit, next: unknown, exclusive: boolean) => {
    if (
      String(limitOf(schema, limit) ?? '') === String(next ?? '') &&
      isExclusive(schema[EXCLUSIVE[limit]]) === exclusive
    ) {
      return false;
    }
    if (isEmpty(next)) {
      delete schema[limit];
      delete schema[EXCLUSIVE[limit]];
    } else if (exclusive && numericExclusive) {
      schema[EXCLUSIVE[limit]] = Number(next);
      delete schema[limit];
    } else {
      schema[limit] = Number(next);
      if (exclusive) schema[EXCLUSIVE[limit]] = true;
      else delete schema[EXCLUSIVE[limit]];
    }
    return true;
  };

  if (COUNTS[field] || field.startsWith('multipleOf')) {
    return write(
      COUNTS[field] ?? 'multipleOf',
      isEmpty(value) ? undefined : Number(value),
    );
  }

  const limit = /^(min|max)imum(\w+)$/.exec(field);
  if (limit) {
    const side = limit[1] === 'min' ? 'Min' : 'Max';
    return writeLimit(
      `${limit[1]}imum` as Limit,
      value,
      !!Reflect.get(form, `exclusive${side}${limit[2]}`),
    );
  }

  const exclusive = /^exclusive(Min|Max)/.exec(field);
  if (exclusive) {
    const key = exclusive[1] === 'Min' ? 'minimum' : 'maximum';
    return writeLimit(key, limitOf(schema, key), !!value);
  }

  if (/pattern$/i.test(field)) return write('pattern', value);
  if (/deprecated/i.test(field)) return write('deprecated', value || undefined);
  if (/^unique/.test(field)) return write('uniqueItems', value || undefined);
  if (field === 'enumDefault') return write('default', typed(schema, value));
  if (field === 'enumExample') return write('example', typed(schema, value));
  if (field === 'defaultBoolean') {
    return write('default', nameOf(value) === 'true');
  }
  if (/^default/.test(field)) return write('default', typed(schema, value));
  if (/^example/.test(field)) return write('example', typed(schema, value));

  if (/Format$/.test(field)) {
    const format = nameOf(value);
    return write('format', format === 'None' ? undefined : format);
  }

  if (/Behavior$/.test(field)) {
    const behavior = nameOf(value);
    const readOnly = write('readOnly', behavior === 'ReadOnly' || undefined);
    const writeOnly = write('writeOnly', behavior === 'WriteOnly' || undefined);
    return readOnly || writeOnly;
  }

  if (/^allow/.test(field)) {
    if (hasAdditionalSchema(schema)) return false;
    delete schema.allowAdditionalProperties;
    if (value) delete target['additionalProperties'];
    else target['additionalProperties'] = false;
    return true;
  }

  if (/^isNullable/.test(field)) {
    const types = [schema.type ?? 'string'].flat().filter((t) => t !== 'null');
    if (nullKeyword !== 'type') write(nullKeyword, value || undefined);
    else if (value) types.push('null');
    schema.type = types.length === 1 ? types[0] : types;
    return true;
  }

  console.warn(`Unhandled field: ${field}`);
  return false;
}

function typed(schema: SchemaObject, value: unknown): unknown {
  const types = [schema.type ?? []].flat();
  const isNumber =
    (types.includes('integer') || types.includes('number')) &&
    !types.includes('string');
  return isNumber && !isEmpty(value) && Number.isFinite(Number(value))
    ? Number(value)
    : value;
}
