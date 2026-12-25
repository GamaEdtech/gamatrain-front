/** A URL slug from a name: lower case, digits and dashes ("BISE Barishal" → "bise-barishal"), as the backend accepts. */
export const slugOf = (value: string | null | undefined) =>
  String(value ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/, '')
