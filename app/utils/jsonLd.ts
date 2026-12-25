// Avoid closing the script element with data from a title or description.
export const serializeJsonLd = (schema: object) => JSON.stringify(schema).replace(/</g, '\\u003c')
