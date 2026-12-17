/**
 * Where a popup's wedge stands, for the side Base UI reports. The wedge is a box
 * `--n-arrow` wide and half as deep, drawn pointing down and turned to match —
 * a rotation of a glyph, which is the one allowance the no-transform rule
 * makes. Its whole depth stands past the popup's edge, less the pixel it
 * overlaps by so no seam shows. Turned a quarter, the box is still laid out
 * across, so on the left and right it is moved out by three quarters of its
 * width: half for its turned depth and a quarter for the turn about its centre.
 * Base UI sets only the offset along the edge, so these never meet its own.
 *
 * Shared by Tooltip, Popover and HoverCard, which each drew the wedge one pixel
 * out on the top and bottom and inside the popup on the left and right.
 *
 * A module of its own rather than a line in `styles.ts`, for the bundle: an
 * InlineCitation reaches `styles.ts` at once and its HoverCard only behind an
 * `import()`, so a constant there that only the HoverCard reads was put in the
 * chunk both share and downloaded before any preview was asked for.
 */
export const popupArrowClasses =
  'data-[side=top]:bottom-[calc(1px_-_var(--n-arrow)/2)] ' +
  'data-[side=bottom]:top-[calc(1px_-_var(--n-arrow)/2)] data-[side=bottom]:rotate-180 ' +
  'data-[side=left]:right-[calc(1px_-_var(--n-arrow)*3/4)] data-[side=left]:-rotate-90 ' +
  'data-[side=right]:left-[calc(1px_-_var(--n-arrow)*3/4)] data-[side=right]:rotate-90';
