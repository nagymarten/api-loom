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
