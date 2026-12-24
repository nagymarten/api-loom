import { ExtendedSwaggerSpec, SchemaObject } from '../../models/swagger.types';

/** The document's models: `definitions` in Swagger 2.0, `components.schemas` in OpenAPI 3. */
export function modelsOf(
  spec: ExtendedSwaggerSpec | null,
): Record<string, SchemaObject> | undefined {
  return spec?.swagger ? spec.definitions : spec?.components?.schemas;
}

/** Like modelsOf, adding the section when the document has none. */
export function modelsSection(
  spec: ExtendedSwaggerSpec,
): Record<string, SchemaObject> {
  if (spec.swagger) return (spec.definitions ||= {});
  return ((spec.components ||= {}).schemas ||= {});
}

export function modelRefPrefix(spec: ExtendedSwaggerSpec | null): string {
  return spec?.swagger ? '#/definitions/' : '#/components/schemas/';
}

/** The model that `ref` points to; undefined when it is not a model of this document. */
export function modelNameOf(
  spec: ExtendedSwaggerSpec | null,
  ref: string | undefined,
): string | undefined {
  const prefix = modelRefPrefix(spec);
  if (!ref?.startsWith(prefix)) return undefined;
  const models = Object.keys(modelsOf(spec) ?? {});
  const pointer = ref.slice(prefix.length);
  // A reference is a URL fragment, so generators may percent-encode the name.
  return [pointer, percentDecoded(pointer)]
    .map((name) => name.replace(/~1/g, '/').replace(/~0/g, '~'))
    .find((name) => models.includes(name));
}

function percentDecoded(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
