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
  const name = ref.slice(prefix.length).replace(/~1/g, '/').replace(/~0/g, '~');
  return Object.keys(modelsOf(spec) ?? {}).find((model) => model === name);
}
