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
