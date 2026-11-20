/**
 * Get form value by field name. Return empty string if field not found.
 */
export function formString(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === "string" ? value : "";
}
