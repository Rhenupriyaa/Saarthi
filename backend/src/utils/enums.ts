export function normalizeEnumAlias(
  value: unknown,
  aliases: Record<string, string>,
): unknown {
  if (typeof value !== 'string') return value
  const key = value
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, '_')
  return aliases[key] ?? value
}
