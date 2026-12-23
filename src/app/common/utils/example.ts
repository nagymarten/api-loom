import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';
import { modelRefPrefix, modelsOf } from './models';

const MAX_REFERENCES = 1000;

/** An example value for the schema: the given one where there is one, else one of its type. */
export function exampleOf(
  schema: SchemaObject,
  spec: ExtendedSwaggerSpec | null,
): unknown {
  const models = modelsOf(spec) ?? {};
  const prefix = modelRefPrefix(spec);
  let followed = 0;

  const build = (part: SchemaObject, open: string[]): unknown => {
    if (!part || typeof part !== 'object') return {};

    if (part.$ref) {
      const name = part.$ref.startsWith(prefix)
        ? part.$ref.slice(prefix.length)
        : '';
      const isKnown = Object.hasOwn(models, name);
      // Cycles end here, and so does a document whose references multiply.
      if (!isKnown || open.includes(name) || ++followed > MAX_REFERENCES) {
        return {};
      }
      return build(models[name], [...open, name]);
    }

    const given = [part.example, part.examples?.[0], part.default].find(
      (value) => value !== undefined,
    );
    if (given !== undefined) return structuredClone(given);
    if (part.enum?.length) return part.enum[0];

    if (part.allOf) {
      const { allOf, ...own } = part;
      const parts = [...allOf, ...(own.properties ? [own] : [])].map((member) =>
        build(member, open),
      );
      return parts.every(isRecord) ? Object.assign({}, ...parts) : parts[0];
    }
    const choice = part.oneOf?.[0] ?? part.anyOf?.[0];
    if (choice) return build(choice, open);

    switch (typeOf(part)) {
      case 'string':
        return 'string_example';
      case 'number':
      case 'integer':
        return 0;
      case 'boolean':
        return true;
      case 'null':
        return null;
      case 'array':
        return part.items ? [build(part.items, open)] : [];
      default:
        return Object.fromEntries(
          Object.entries(part.properties ?? {}).map(([name, property]) => [
            name,
            build(property, open),
          ]),
        );
    }
  };

  return build(schema, []);
}

function typeOf(schema: SchemaObject): string | undefined {
  const types = [schema.type ?? []].flat();
  if (!types.length && schema.items) return 'array';
  return types.find((type) => type !== 'null') ?? types[0];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
