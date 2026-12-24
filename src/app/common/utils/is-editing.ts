/** Whether the user is in a field or a popover of this tab. */
export function isEditing(): boolean {
  if (document.querySelector('.p-popover')) return true;

  // A field keeps the focus in a background tab, but its blur has saved it.
  return (
    document.hasFocus() &&
    !!document.activeElement?.matches('input, textarea, [role=combobox]')
  );
}
