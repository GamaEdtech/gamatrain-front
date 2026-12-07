/** A board's logo as the backend gives it: an uploaded logo's address, or one of the site's own `/images/boards/{icon}.svg`. */
export interface BoardLogoItem {
  icon?: string | null
  logoUrl?: string | null
}

/** An uploaded logo's address (http or https), else null: the site's own SVGs are named by `icon` instead. */
export const uploadedLogoUrl = (logo?: string | null) => (logo && /^https?:\/\//i.test(logo) ? logo : null)

/** Where a board's logo image is: its uploaded logo, else the site's own SVG, else none (a generic icon is shown). */
export const boardLogoSrc = (board?: BoardLogoItem | null) =>
  board?.logoUrl || (board?.icon ? `/images/boards/${board.icon}.svg` : undefined)
