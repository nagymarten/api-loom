const text = (value: unknown): string | undefined =>
  JSON.stringify(value, (key, part) =>
    key === 'x-myappika' ? undefined : part,
  );

/** Whether two parts of a document are equal, leaving out the editor's row ids. */
export function sameContent(a: unknown, b: unknown): boolean {
  return text(a) === text(b);
}
