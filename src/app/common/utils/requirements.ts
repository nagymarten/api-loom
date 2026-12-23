import { SecurityRequirement } from '../../models/swagger.types';

interface Operation {
  security?: SecurityRequirement[];
  callbacks?: Record<string, object>;
}

/** The operations of a map of path items, with those of their callbacks. */
export function operationsIn(pathItems: object | undefined): Operation[] {
  return Object.values(pathItems ?? {})
    .flatMap((item) => Object.values(item ?? {}) as Operation[])
    .flatMap((operation) => [
      operation,
      ...Object.values(operation?.callbacks ?? {}).flatMap(operationsIn),
    ]);
}

/** Where the scheme is required: the document, its operations, webhooks or callbacks. */
export function requirementsNaming(
  node: unknown,
  key: string,
  at: string[] = [],
): string[] {
  if (!node || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([name, value]) => {
    const here = [...at, name];
    return name === 'security' &&
      Array.isArray(value) &&
      value.some((requirement) => Object.hasOwn(requirement ?? {}, key))
      ? [here.join(' › ')]
      : requirementsNaming(value, key, here);
  });
}
