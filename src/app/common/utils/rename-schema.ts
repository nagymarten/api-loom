import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';

/** Renames a model and its references. False, with nothing changed, for a name that is empty, unchanged or taken. */
export function renameSchema(
  spec: ExtendedSwaggerSpec,
  oldName: string,
  newName: string,
): boolean {
  const schemas = spec.swagger ? spec.definitions : spec.components?.schemas;
  if (!schemas?.[oldName] || !newName.trim() || schemas[newName]) return false;

  // Rebuilt key by key so the model keeps its place in the document.
  const entries = Object.entries(schemas);
  entries.forEach(([name]) => delete schemas[name]);
  entries.forEach(([name, schema]: [string, SchemaObject]) => {
    schemas[name === oldName ? newName : name] = schema;
  });

  const prefix = spec.swagger ? '#/definitions/' : '#/components/schemas/';
  replaceRefs(spec, prefix + pointer(oldName), prefix + pointer(newName));
  return true;
}

const pointer = (name: string): string =>
  name.replace(/~/g, '~0').replace(/\//g, '~1');

function replaceRefs(node: unknown, from: string, to: string): void {
  if (!node || typeof node !== 'object') return;
  const object = node as Record<string, unknown>;

  for (const [key, value] of Object.entries(object)) {
    if (key === '$ref') {
      object[key] = renamed(value, from, to);
    } else if (key === 'discriminator') {
      const mapping = (value as { mapping?: Record<string, unknown> })?.mapping;
      for (const name of Object.keys(mapping ?? {})) {
        mapping![name] = renamed(mapping![name], from, to);
      }
    } else {
      replaceRefs(value, from, to);
    }
  }
}

function renamed(ref: unknown, from: string, to: string): unknown {
  if (typeof ref !== 'string') return ref;
  return ref === from || ref.startsWith(from + '/')
    ? to + ref.slice(from.length)
    : ref;
}
