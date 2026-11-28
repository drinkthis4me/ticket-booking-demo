export function preprocessEmptyValue(val: unknown): unknown {
  // ?key=val1&key=val2 -> last value wins
  if (Array.isArray(val)) {
    val = val.at(-1);
  }
  if (val === "" || val === undefined || val === null) return undefined;
  return val;
}
