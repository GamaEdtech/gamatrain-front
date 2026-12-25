// A question in Arabic, Persian or Urdu comes with direction "rtl" (the backend works it out from the text): its block is
// laid out right to left. Anything else keeps the page's own direction.
export const questionDir = (direction?: string | null) => (direction === 'rtl' ? 'rtl' : undefined)
