/**
 * The pieces every Neba component is built out of.
 *
 * None of this is exported from `src/index.ts` — it is the library talking to
 * itself. It lives here for one reason: a `size` of `md` has to be 32px on a
 * Button, a TextField, a Select and a Chip, and a table copied into eleven
 * files is a table that will disagree with itself by the twelfth.
 *
 * The two things that cannot move out of a component are its variant classes
 * and its layout — those genuinely differ. Heights, radii, type scale, padding
 * tracks, the frosted surface, the transition and the colour slots do not.
 *
 * Tailwind only sees class names written out literally, so everything here is a
 * complete class string rather than something assembled at runtime. `@source
 * '.'` in `styles.css` covers this folder in the repository and in `dist/`.
 *
 * And a multi-part string is written with `+` or a template literal, never as
 * `[…].join(' ')`. A bundler folds the first two at build time and drops the
 * constant when nothing reads it; it cannot prove a *call* is free of side
 * effects, so a `join` makes every export in this file a fixed cost on the
 * smallest component in the library. Three of them were 0.1 kB gzipped on a
 * Chip before anything imported them.
 */

import type * as React from 'react';
import type {
  NebaColor,
  NebaDensity,
  NebaElevation,
  NebaOrientation,
  NebaSize,
  NebaVariant
} from '../types.js';

/* ---------------------------------------------------------------------------
 * Scales
 * ------------------------------------------------------------------------- */

/**
 * Corner radius. ~45% of the control height at every step, held just short of
 * the 50% that would make it a pill.
 */
export const radiusClasses: Record<NebaSize, string> = {
  xs: 'rounded-(--neba-radius-xs)',
  sm: 'rounded-(--neba-radius-sm)',
  md: 'rounded-(--neba-radius-md)',
  lg: 'rounded-(--neba-radius-lg)',
  xl: 'rounded-(--neba-radius-xl)'
};

/**
 * The height of a control, and the one number the whole library lines up on:
 * a Button, a TextField, a Select and a Chip of the same `size` sit on the same
 * baseline in the same row.
 *
 * The steps are deliberately uneven. `md` (32px) is the desktop workhorse,
 * `xs`/`sm` are for dense toolbars and table rows, `lg`/`xl` are for the one
 * action a screen is actually about — so the gaps widen at both ends rather
 * than marching up in equal 4px increments.
 *
 * Density never touches these.
 */
export const controlHeightClasses: Record<NebaSize, string> = {
  xs: 'h-5.5',
  sm: 'h-6.5',
  md: 'h-8',
  lg: 'h-10',
  xl: 'h-12'
};

/**
 * The same ladder as a **floor**, which is what a field's shell takes.
 *
 * A control the library draws the contents of is exactly as tall as the ladder
 * says. A field holds a caller's own text, and the size of that text is the
 * first thing a caller changes — a cron expression set at `2.4rem`, which is
 * the whole point of the tool it belongs to, had its glyphs cut off by a 48px
 * row. A fixed height made that unfixable without an `!important`, which is
 * the signal that the height was the wrong shape rather than the wrong number.
 *
 * Nothing moves at the library's own sizes: a field whose text fits is the
 * height it always was. It is a floor only on the field shells, never on a
 * Button or a Chip — those are flex children of a row a caller arranges, and a
 * minimum height there is a control that stretches to whatever is beside it.
 */
export const fieldHeightClasses: Record<NebaSize, string> = {
  xs: 'min-h-5.5',
  sm: 'min-h-6.5',
  md: 'min-h-8',
  lg: 'min-h-10',
  xl: 'min-h-12'
};

/**
 * The same ladder as raw lengths, for the arithmetic a class cannot do.
 *
 * `paddingXValues` is here for the same reason one level down: Tailwind only
 * ever sees class names written out literally, so "three rows of tabs tall" is a
 * number a component has to multiply. **Keep the two in step** — a height that
 * disagrees with its class is a cap that lands half a row out.
 */
export const controlHeightValues: Record<NebaSize, string> = {
  xs: '1.375rem',
  sm: '1.625rem',
  md: '2rem',
  lg: '2.5rem',
  xl: '3rem'
};

/**
 * How wide content is allowed to get — a Container's `maxWidth`, and the same
 * prop on a Header and a Footer whose bar spans the window while what is on it
 * lines up with the page.
 *
 * Written here once because the three had a copy each, and in `rem` rather than
 * in Tailwind's named `max-w-*` steps so that a Container's `lg` and a `lg:`
 * variant are the same 64rem. Tailwind's own container scale is a different set
 * of numbers, and two ladders called `lg` on one page is how a layout drifts by
 * a few pixels for no reason anybody can find later.
 *
 * Four of the five are exactly the breakpoint floors. `xs` is the one that is
 * not — a measure of zero is not a thing — and that is the whole of the
 * difference between this ladder and `NebaBreakpoint`.
 */
export const measureWidths: Record<NebaSize, string> = {
  xs: '30rem',
  sm: '40rem',
  md: '48rem',
  lg: '64rem',
  xl: '80rem'
};

/**
 * One value of a `maxWidth`, as the length the `--n-max-w` slot takes.
 *
 * A step of the ladder resolves to its `rem`; anything else is a length the
 * caller wrote and is passed through untouched, so `'48rem'`, `'60ch'`,
 * `'min(90vw, 72rem)'` and `640` all reach `max-width` meaning what they say.
 * `'none'` is not in the table and therefore falls through to the CSS keyword,
 * which is what it already was.
 */
export function measureValue(value: NebaSize | 'none' | number | string): string {
  if (typeof value === 'number') return `${value}px`;

  return measureWidths[value as NebaSize] ?? value;
}

/** The same numbers as a width, for a control with nothing to pad against. */
export const controlSquareClasses: Record<NebaSize, string> = {
  xs: 'w-5.5',
  sm: 'w-6.5',
  md: 'w-8',
  lg: 'w-10',
  xl: 'w-12'
};

/** A control's label. One line, so the leading comes from `leading-none`. */
export const controlTextClasses: Record<NebaSize, string> = {
  xs: 'text-[0.6875rem]',
  sm: 'text-[0.75rem]',
  md: 'text-[0.8125rem]',
  lg: 'text-[0.9375rem]',
  xl: 'text-[1.0625rem]'
};

/**
 * The same type scale with an explicit leading, for the controls that hold text
 * which may wrap — a textarea, a select option, a table cell. The line heights
 * have to agree with `controlHeightClasses` or a one-row control would stop
 * lining up with a single-line one.
 */
export const controlTextLeadingClasses: Record<NebaSize, string> = {
  xs: 'text-[0.6875rem]/[0.875rem]',
  sm: 'text-[0.75rem]/[1rem]',
  md: 'text-[0.8125rem]/[1.25rem]',
  lg: 'text-[0.9375rem]/[1.375rem]',
  xl: 'text-[1.0625rem]/[1.625rem]'
};

/** Labels, descriptions and error messages: one step below the control's text. */
export const metaTextClasses: Record<NebaSize, string> = {
  xs: 'text-[0.625rem]',
  sm: 'text-[0.6875rem]',
  md: 'text-[0.75rem]',
  lg: 'text-[0.8125rem]',
  xl: 'text-[0.875rem]'
};

/**
 * `metaTextClasses` as raw lengths, for text whose size has to travel in the
 * same inline style object as the rest of what positions it — an Image's
 * watermark, which is placed, tinted and turned inline. Keep the two in step.
 */
export const metaTextValues: Record<NebaSize, string> = {
  xs: '0.625rem',
  sm: '0.6875rem',
  md: '0.75rem',
  lg: '0.8125rem',
  xl: '0.875rem'
};

/**
 * Horizontal padding, and the only thing `density` is allowed to touch. The two
 * tracks are roughly 2:1 so the difference is legible at a glance rather than a
 * two-pixel nudge.
 */
export const paddingXClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'px-2.5', sm: 'px-3', md: 'px-4', lg: 'px-5', xl: 'px-6' },
  compact: { xs: 'px-1.5', sm: 'px-2', md: 'px-2.5', lg: 'px-3', xl: 'px-4' }
};

/**
 * A glyph standing on its own, rather than one riding on a label.
 *
 * `iconClasses` below sizes an icon *inside* a control at `1.2em`, which is
 * right when there is a word next to it to be measured against. An `Icon` on its
 * own has no word, so it needs a box — and the box is its own ladder rather than
 * a step off `controlHeightClasses`, because an icon is not a control: at 32px a
 * `md` glyph would be the size of the button it usually sits in.
 *
 * The steps are the sizes icon sets are actually drawn at — 14, 16, 20, 24, 28 —
 * so a Neba `Icon` lands on the same grid as whatever library the glyph came
 * from and never has to be resampled.
 */
export const iconSizeClasses: Record<NebaSize, string> = {
  xs: 'size-3.5',
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
  xl: 'size-7'
};

/**
 * A tick box: the square a Checkbox draws and the circle a Radio draws.
 *
 * Its own ladder rather than a step off `controlHeightClasses`, because a tick
 * is not a control you can put a label inside — it is an indicator next to one,
 * and it is sized against the text beside it rather than against the row.
 */
export const tickSizeClasses: Record<NebaSize, string> = {
  xs: 'size-3.5',
  sm: 'size-4',
  md: 'size-4.5',
  lg: 'size-5',
  xl: 'size-6'
};

/**
 * And its own radius, at ~30% rather than the ~45% the control ladder uses.
 * `--neba-radius-md` is 14px, which on an 18px box is a circle — and a checkbox
 * that is round is a radio button. The intent is the same as everywhere else:
 * a sheet with the corners cut off, never a pill.
 */
export const tickRadiusClasses: Record<NebaSize, string> = {
  xs: 'rounded-[0.25rem]',
  sm: 'rounded-[0.3125rem]',
  md: 'rounded-[0.375rem]',
  lg: 'rounded-[0.4375rem]',
  xl: 'rounded-[0.5rem]'
};

/**
 * The dot inside a checked Radio.
 *
 * Whole pixels at every step rather than a percentage of the ring around it.
 * `38%` of an 18px box is 6.08px, and a circle whose diameter lands between two
 * device pixels is antialiased unevenly on its four sides — which is exactly
 * what reads as "the dot is not centred" even when the box says it is.
 *
 * **And an even number of them**, which is the half of that rule the diameters
 * missed. A ring is an even box with a 1px border on each side, so what the
 * flex row centres the dot in is an even content box: 12, 14, 16, 18 and 22
 * pixels. An odd dot in an even box leaves a half-pixel on every side, and is
 * then drawn half a device pixel out of step with the ring it sits in — the
 * ring antialiased on one grid and the dot on another, which the eye reads as
 * an offset in whichever direction the rounding fell. Three of the five steps
 * were odd, the default among them.
 *
 * The even ladder is the old one with the gap around the dot rounded down to a
 * whole pixel — 3, 4, 4, 5 and 6. `sm` and `lg` do not move at all.
 */
export const tickDotClasses: Record<NebaSize, string> = {
  xs: 'size-1.5',
  sm: 'size-1.5',
  md: 'size-2',
  lg: 'size-2',
  xl: 'size-2.5'
};

/**
 * The line box a tick and its label share.
 *
 * Both the tick's wrapper and the label are measured against it: the wrapper is
 * `h-[1lh]` so the box centres on the label's *first* line rather than on the
 * whole block, and that only lines up if the two agree on what a line is. Left
 * to inherit, `1lh` picks up whatever leading the host page happens to set and
 * the tick drifts a pixel or two off the text beside it.
 */
export const tickRowLeadingClasses = 'leading-[1.4]';

/**
 * What a finger gets, on a control drawn smaller than one.
 *
 * A tick, a switch and the × on a Chip are all sized against the text beside
 * them, and text is smaller than 24px — which is what WCAG 2.5.8 asks a target
 * to be in both directions. The class grows the pressable box and draws
 * nothing; `styles.css` says how, and why it is CSS rather than an arbitrary
 * variant. It needs `relative` on the element, which every control that uses it
 * already has.
 *
 * Not applied to the controls on the height ladder. A Button at `xs` is 22px
 * tall and equally short of the minimum, but a Button sits in a row of other
 * Buttons and its label is the target — growing it two pixels past its own edge
 * would take the press off whatever it was next to.
 */
export const hitAreaClasses = 'neba-hit';

/**
 * The same two tracks again, as raw lengths.
 *
 * These exist for one element: a table cell. `<td>` and `<th>` are among the
 * very few tags that host stylesheets still style by name — VitePress's
 * `.vp-doc td`, Tailwind Typography's `.prose td`, every CSS framework ever —
 * and all of those are two-class selectors that a utility cannot outrank. A
 * Table therefore writes its cell padding inline, where nothing can reach it.
 *
 * Keep these in step with `paddingXClasses`. They are the same numbers: the
 * Tailwind spacing scale is 0.25rem per step.
 */
export const paddingXValues: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: '0.625rem', sm: '0.75rem', md: '1rem', lg: '1.25rem', xl: '1.5rem' },
  compact: { xs: '0.375rem', sm: '0.5rem', md: '0.625rem', lg: '0.75rem', xl: '1rem' }
};

/** Between a control's own parts — an icon and its label. */
export const gapClasses: Record<NebaSize, string> = {
  xs: 'gap-1',
  sm: 'gap-1.5',
  md: 'gap-1.5',
  lg: 'gap-2',
  xl: 'gap-2.5'
};

/** Between a label, the control under it and the text under that. */
export const stackGapClasses: Record<NebaSize, string> = {
  xs: 'gap-1',
  sm: 'gap-1',
  md: 'gap-1.5',
  lg: 'gap-1.5',
  xl: 'gap-2'
};

/* ---------------------------------------------------------------------------
 * Sheet typography
 *
 * A control holds one line of text at a fixed height. A *sheet* — a Card, an
 * Alert, a Dialog, a List row — holds a heading, a paragraph and a footer, all
 * of which wrap. That is a different problem, and these four tables are its
 * answer: they are what Card was written with, moved here the moment a second
 * sheet-shaped component needed the same ladder.
 *
 * The subtitle deliberately has no table of its own — it is `metaTextClasses`,
 * the same step below the body that a field's description sits on.
 * ------------------------------------------------------------------------- */

/**
 * A sheet's heading: one step above the body, on the same ladder the controls
 * use, so a card's title lines up with the buttons that end up inside it.
 */
export const sheetTitleClasses: Record<NebaSize, string> = {
  xs: 'text-[0.75rem]/[1rem]',
  sm: 'text-[0.8125rem]/[1.125rem]',
  md: 'text-[0.9375rem]/[1.25rem]',
  lg: 'text-[1.0625rem]/[1.5rem]',
  xl: 'text-[1.25rem]/[1.75rem]'
};

/**
 * What a sheet puts on the element around its `title`.
 *
 * A plain string needs nothing. A sheet that belongs in the document outline is
 * given a real heading, `title={<h2>…</h2>}`, and that heading arrives with the
 * browser's 1.5em bold and its margins, which would ignore the scale
 * `sheetTitleClasses` just set — so it inherits the wrapper's font and loses
 * its margins.
 *
 * At two strengths, as Typography's scale is. The **guard** reaches a heading
 * with no `class` at all, at three classes' worth, because `.prose h2` and
 * `.vp-doc h2` are a class plus a tag: without it a `<Card title={<h2>…</h2>}>`
 * inside rendered Markdown came out at 24px where the card asked for 15px. A
 * heading that carries a class gets only the **floor**, at zero specificity,
 * which still takes the browser's defaults away and loses to every class on it,
 * so `title={<h2 className="text-xl">…</h2>}` is 20px. The heading is the
 * caller's element, so its classes cannot be read per property the way
 * `internal/overrides.ts` reads a component's own `className`; having one at
 * all is where the line is drawn.
 *
 * These are utilities rather than a rule in `styles.css`, which in a consumer's
 * own Tailwind build is unlayered and would beat every class on the heading.
 * `neba-title` closes the guard's selector, and is a hook as well.
 */
export const sheetTitleHeadingClasses =
  'neba-title ' +
  '[&.neba-title_:where(h1,h2,h3,h4,h5,h6):not([class])]:[font:inherit] ' +
  '[&.neba-title_:where(h1,h2,h3,h4,h5,h6):not([class])]:m-0 ' +
  '[:where(&)_:where(h1,h2,h3,h4,h5,h6)]:[font:inherit] ' +
  '[:where(&)_:where(h1,h2,h3,h4,h5,h6)]:m-0';

/**
 * The same ladder, for a title that is a real heading element.
 *
 * Most titles in the library are a `<div>` or a `<span>`, which nothing styles
 * by tag name. Three are not: an Accordion's header, an inline Drawer's title
 * and a HowToSteps step all have to be `h1`–`h6` to belong in the document
 * outline, and those are the tags a host stylesheet is most certain to have
 * reached already. `.prose h2` and VitePress's `.vp-doc h2` set `font-size`,
 * `line-height` and `font-weight` on them at one class plus one tag, which a
 * utility of one class cannot outrank — measured, an Accordion header inside a
 * rendered-Markdown article came out at 20px where the sheet asked for 15px,
 * and a HowToSteps step at 18px and one weight heavier.
 *
 * So those three write their type through `[&.neba-heading]`, which compiles to
 * two classes, and carry `neba-heading` to close the selector. It is the same
 * guard `neba-link` and `neba-typography` write. A Drawer's title is the one of
 * the three that takes a caller's class, `classNames.title`, so it drops to
 * `headingTitleFloorClasses` below for the size and the leading when that class
 * sets either (`internal/overrides.ts`).
 *
 * This is a second spelling of one ladder, which is normally the thing to avoid.
 * It is checked rather than trusted — `test/package/resolution.test.ts` asserts
 * that this table is exactly the one above with the prefix on each token, so the
 * two cannot drift.
 */
export const headingTitleClasses: Record<NebaSize, string> = {
  xs: '[&.neba-heading]:text-[0.75rem]/[1rem]',
  sm: '[&.neba-heading]:text-[0.8125rem]/[1.125rem]',
  md: '[&.neba-heading]:text-[0.9375rem]/[1.25rem]',
  lg: '[&.neba-heading]:text-[1.0625rem]/[1.5rem]',
  xl: '[&.neba-heading]:text-[1.25rem]/[1.75rem]'
};

/**
 * The same ladder at zero specificity: the floor a heading's size and leading
 * drop to when a caller's class sets either, so that class wins. The resolution
 * test holds it to `sheetTitleClasses` the same way.
 */
export const headingTitleFloorClasses: Record<NebaSize, string> = {
  xs: '[:where(&)]:text-[0.75rem]/[1rem]',
  sm: '[:where(&)]:text-[0.8125rem]/[1.125rem]',
  md: '[:where(&)]:text-[0.9375rem]/[1.25rem]',
  lg: '[:where(&)]:text-[1.0625rem]/[1.5rem]',
  xl: '[:where(&)]:text-[1.25rem]/[1.75rem]'
};

/**
 * Body copy: the control type scale with the leading opened up, because a
 * label is one line and a body is a paragraph.
 */
export const sheetBodyClasses: Record<NebaSize, string> = {
  xs: 'text-[0.6875rem]/[1rem]',
  sm: 'text-[0.75rem]/[1.125rem]',
  md: 'text-[0.8125rem]/[1.375rem]',
  lg: 'text-[0.9375rem]/[1.5rem]',
  xl: 'text-[1.0625rem]/[1.75rem]'
};

/** Title to subtitle. Tight — they are one block of text, not two sections. */
export const sheetHeaderGapClasses: Record<NebaSize, string> = {
  xs: 'gap-0.5',
  sm: 'gap-0.5',
  md: 'gap-1',
  lg: 'gap-1',
  xl: 'gap-1.5'
};

/** Between a sheet's sections, when there are no dividers to separate them. */
export const sheetSectionGapClasses: Record<NebaSize, string> = {
  xs: 'gap-1.5',
  sm: 'gap-2',
  md: 'gap-3',
  lg: 'gap-3.5',
  xl: 'gap-4'
};

/**
 * Room around the scrolling body of a Dialog and a Drawer, when there are no
 * dividers, and the negative margin that hands it straight back, so nothing on
 * the sheet moves.
 *
 * A scroll container clips at its padding box, and two things are drawn past
 * the top of a field: its focus ring, 4px out, and a label floated onto its top
 * edge, half that label's line box out. The bottom only ever needs the ring. The
 * top is half of `floatLeadingValues` in `internal/notch.tsx`, at the same size,
 * so a field the size of its sheet keeps its whole label — keep the two in step.
 *
 * Each step also fits inside `sheetSectionGapClasses` beside it, which is what
 * the negative margin is taken back out of under a header. Past the gap, the
 * body would lie over the header's last pixels and take their clicks.
 *
 * It is written on `padding-block` and `margin-block`, the properties `py-*` and
 * `-my-*` set, so a caller's `py-*` in `classNames.body` competes with it on one
 * property. Split into `pt-*` and `pb-*`, it sorts after every `py-*`, and a
 * caller's `py-*` stops applying.
 */
export const sheetScrollRoomClasses: Record<NebaSize, string> = {
  xs: '[padding-block:0.375rem_0.25rem] [margin-block:-0.375rem_-0.25rem]',
  sm: '[padding-block:0.4375rem_0.25rem] [margin-block:-0.4375rem_-0.25rem]',
  md: '[padding-block:0.5rem_0.25rem] [margin-block:-0.5rem_-0.25rem]',
  lg: '[padding-block:0.5rem_0.25rem] [margin-block:-0.5rem_-0.25rem]',
  xl: '[padding-block:0.5625rem_0.25rem] [margin-block:-0.5625rem_-0.25rem]'
};

/**
 * Between the options of a RadioGroup or a CheckboxGroup, when no `spacing`
 * says otherwise.
 *
 * A column stands on the ladder above, the one a Form and a Fieldset put
 * between their fields, so at `md` an option is as far from the next as a
 * field is: a column of checkboxes and a column of text fields set side by side
 * keep one rhythm. A row keeps a wider step along it, because a label has to
 * end visibly before the next box starts, and puts its wrapped lines on the
 * column's step.
 */
export const optionGapClasses: Record<NebaOrientation, Record<NebaSize, string>> = {
  vertical: sheetSectionGapClasses,
  horizontal: {
    xs: 'gap-x-5 gap-y-1.5',
    sm: 'gap-x-5 gap-y-2',
    md: 'gap-x-5 gap-y-3',
    lg: 'gap-x-5 gap-y-3.5',
    xl: 'gap-x-5 gap-y-4'
  }
};

/* ---------------------------------------------------------------------------
 * Surface
 * ------------------------------------------------------------------------- */

/**
 * The frosted surface: a translucent fill over a blurred backdrop, a tile of
 * noise blended into it for tooth, and an angled sheen. The blur makes it a
 * sheet of something; the noise makes that something acrylic rather than glass.
 */
export const surfaceClasses =
  '[background-image:var(--neba-grain),var(--neba-sheen)] [background-blend-mode:overlay,normal] [backdrop-filter:var(--neba-blur)]';

/**
 * The colour a focus ring travels from: an outline that is declared, so that it
 * has a starting colour, and no width, so that nothing is painted until the
 * focus lands.
 *
 * The width is what stays at zero rather than sitting at 2px waiting to be
 * coloured in, and that is what keeps a forced palette honest: a browser in
 * forced colours replaces every colour it is given, `transparent` included, so
 * a ring held at full width would be painted around every control on the page.
 * There is nothing to replace in an outline that is not drawn.
 *
 * What it costs is the way out — the width drops the moment the focus leaves,
 * so a ring fades in and then goes at once. That is the right way round for the
 * one mark that says where the keyboard is: a ring on its way out while the
 * next one is on its way in is two answers to a question with one.
 */
export const ringRestClasses = '[outline:0_solid_transparent]';

/**
 * The house transition. Per-property durations in the order the property list
 * declares them: the fill drains back slowly while edges and shadows keep up
 * with the pointer.
 *
 * `outline-color` is in the list so the focus ring *arrives* rather than
 * appears, at the same 160ms the hairline under it turns — the two are one
 * edge, and an edge half of which is instant reads as two things happening.
 *
 * It is the **colour** and deliberately not the width, which is what this
 * carried first. A browser paints an outline at a whole device pixel, so a
 * width travelling from 0 to 2px does not grow: it is a full 1px ring from the
 * first frame after zero, holds there for the whole duration, and snaps to 2px
 * at the end. Two jumps with a dead interval between them, which is exactly
 * what "the focus stutters" describes, and no easing can smooth a property the
 * compositor rounds. Colour has 256 steps per channel and none of them round.
 *
 * Which is why the resting ring is in here rather than beside each ring that is
 * drawn. `outline-color` initialises to `currentColor`, so an element that only
 * declares the *focused* half fades its ring in from whatever colour its text
 * is — white on a solid Button, the muted grey on a table row. There are around
 * thirty of those, and the one that got missed would be the bug. Anything that
 * takes the house transition takes the colour it starts from with it, and the
 * four ring strings below repeat the same class for the handful of elements
 * that draw a ring without taking the transition.
 *
 * No `transform` is in the list, and none should ever be added — scaling a
 * control resamples its label, and a label that shimmers under the cursor is
 * what reads as cheap.
 */
export const transitionClasses =
  `${ringRestClasses} ` +
  '[transition-property:background-color,border-color,box-shadow,color,outline-color] ' +
  '[transition-duration:var(--neba-duration-fill),var(--neba-duration),var(--neba-duration),var(--neba-duration),var(--neba-duration)] ' +
  '[transition-timing-function:var(--neba-ease)]';

/**
 * Press is instant, release is slow — the house interaction signature. Pressing
 * zeroes every duration, so the whole control lands on the frame of the click
 * and then decays.
 */
export const pressTransitionClasses = 'active:[transition-duration:0ms]';

/**
 * The same, for a handle that is dragged. `:active` is not a press a drag can
 * rely on: a finger on a `touch-none` handle may never set it, and a captured
 * pointer can leave the handle while it is still held. The mark a drag puts on
 * its target is set on the press and taken off on the release in every case.
 */
export const dragPressClasses =
  'active:[transition-duration:0ms] data-[dragging]:[transition-duration:0ms]';

/**
 * The two ends of a popup's fade: not there yet, and not there any more.
 *
 * Split out from `popupFadeClasses` below for exactly one caller —
 * NavigationMenu's popup also travels in width and height as the reader moves
 * between two menus, so its `transition` shorthand has to name three properties
 * and a second shorthand beside it would win or lose by stylesheet order rather
 * than by intent. Everything else wants the whole thing.
 */
export const popupFadeStateClasses =
  'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0';

/**
 * How every floating surface in the library arrives and leaves.
 *
 * Opacity, and nothing else. A popup that scales or slides has spent 160ms
 * dragging its own text across the screen — and unlike a control, a popup is
 * mostly text: a menu row the pointer was already reaching for, a dialog
 * somebody has started reading, a calendar cell under a finger that is already
 * moving. The house rule against transforming a control is the same rule, and
 * this is where it lands for the things that float.
 *
 * It is written here rather than in each of them because there were fourteen
 * copies of it and the fifteenth and sixteenth — Select's popup and Combobox's —
 * were never written at all, which is the failure mode a shared table exists to
 * prevent. Base UI supplies the `data-starting-style` / `data-ending-style` pair
 * on every popup, backdrop and toast, so the same two lines fit all of them.
 */
export const popupFadeClasses =
  '[transition:opacity_var(--neba-duration)_var(--neba-ease)] ' + popupFadeStateClasses;

/**
 * The focus ring, written as the `outline` shorthand rather than Tailwind's
 * `outline-2` + colour pair: the utilities route the style through
 * `--tw-outline-style`, which any `outline-none` on the element (ours or a
 * consumer's) would zero out.
 *
 * Declared at rest as well — `ringRestClasses` — which is the whole of what
 * lets it arrive rather than appear. `outline-style` is a discrete property, so
 * a ring that exists only in the focused state has nothing to travel from; a
 * colour has. Whatever draws the house transition gets that for nothing, and a
 * reader who has asked for less motion gets it instantly, because every
 * duration in this library is one token.
 *
 * The focused state still carries the **whole shorthand** rather than the
 * colour alone, and that is not a duplicate: the resting declaration is one
 * class, and a host stylesheet's `:focus-visible { outline: auto }` — which
 * normalize and several site themes ship — is also one selector, so the two
 * would be decided by whichever was generated last. Written as a class plus a
 * pseudo-class it outranks them and the ring cannot be taken away by a
 * stylesheet that has never heard of this library.
 */
export const focusRingClasses = `${ringRestClasses} outline-offset-2 focus-visible:[outline:2px_solid_var(--n-ring)]`;

/**
 * The same ring drawn inside the edge, for a control inside a box that clips:
 * an Accordion's header in a sheet, a Pill's button in its lozenge, a
 * HowToSteps row in a rail that scrolls. Two pixels outside would be cut off
 * by the very box the control is in.
 */
export const insetRingClasses = `${ringRestClasses} outline-offset-[-2px] focus-visible:[outline:2px_solid_var(--n-ring)]`;

/**
 * The same ring, drawn by whichever descendant actually takes focus.
 *
 * `:has()` is what keeps it to keyboard focus, and it is newer than the rest of
 * the library's floor: Firefox 113 to 120 have no `:has()`, and a Rating there
 * had no focus indicator at all, because the ring is the only one it draws. The
 * fallback asks `:focus-within` instead, in exactly the browsers that cannot ask
 * the other question — so it also rings a star that was clicked, which is the
 * price of having no way to tell the two apart. The two rules never both apply,
 * so their order in the stylesheet decides nothing.
 */
export const focusWithinRingClasses = `${ringRestClasses} outline-offset-2 has-[:focus-visible]:[outline:2px_solid_var(--n-ring)] supports-[not_selector(:has(*))]:focus-within:[outline:2px_solid_var(--n-ring)]`;

/**
 * The ring a **field's shell** takes, and the one place in the library it is
 * flush with the edge instead of standing off it.
 *
 * A field's hairline turns the ring's own colour the moment the focus lands,
 * so a ring held two pixels out draws a second line with a stripe of page
 * between the two. That is the shape that reads as a control wearing a halo
 * rather than as an edge that has thickened, and it is the one thing about a
 * focused field people describe as looking dated. Flush, the border and the
 * ring are one edge — which is what they are.
 *
 * It is the field shells and nothing else, for a reason worth writing down: a
 * ring flush against a *filled* control would sit on a fill of its own family,
 * and `--n-ring` over `--n-fill` is not a contrast anybody can rely on. What
 * makes a field the exception is that its sheet is the undyed panel, so the
 * ring has the page to be seen against however the control is variant-ed.
 */
export const fieldRingClasses = `${ringRestClasses} outline-offset-0 has-[:focus-visible]:[outline:2px_solid_var(--n-ring)]`;

/**
 * How long a field takes to answer the focus.
 *
 * The six field shells held every duration at 0ms while the focus was inside,
 * which is the house rule about a press applied one step too far: clicking
 * into a field is a press, but what that made instant is the focus *ring*, and
 * a ring is not the answer to a press. It is the answer to the caret being
 * somewhere, and it arrives from a Tab as often as from a click.
 *
 * So the edge, the sheet and the ring travel together, at the house duration
 * rather than the fill's longer one — a field that took 340ms to light up
 * would be answering after the reader had started typing.
 */
export const fieldFocusTransitionClasses =
  'focus-within:[transition-duration:var(--neba-duration)]';

/**
 * Cutting text off after a given number of lines.
 *
 * Two different mechanisms wearing one name: a single line is
 * `text-overflow: ellipsis`, which keeps the text on its own baseline, and more
 * than one needs the line-clamp box, which only ellipsises because WebKit says
 * so. It is shared because `lines` has to mean the same thing on a Typography
 * and on the title of an accordion section.
 *
 * The count reaches the box through an `--n-lines` slot that `clampSlot`
 * writes, rather than through a class per count. The classes stopped at six,
 * so `lines={8}` clamped at six without a word.
 */
export function clampClasses(lines: number): string {
  return lines > 1 ? 'line-clamp-(--n-lines)' : 'truncate';
}

/** The count `clampClasses` reads, for the element that carries its class. */
export function clampSlot(lines: number | undefined): React.CSSProperties | undefined {
  return lines !== undefined && lines > 1
    ? ({ '--n-lines': Math.floor(lines) } as React.CSSProperties)
    : undefined;
}

/** Icons track their label rather than carrying a size of their own. */
export const iconClasses = '[&_svg]:pointer-events-none [&_svg]:size-[1.2em] [&_svg]:shrink-0';

/**
 * A Select's trigger: a TextField's shell, to the pixel. Here rather than in
 * `Select.tsx` because a DataTable's rows-per-page control draws the closed
 * Select before the Select's own chunk arrives, and the two must not drift.
 */
export const selectTriggerClasses =
  'group relative flex w-full cursor-pointer items-center select-none ' +
  '[-webkit-tap-highlight-color:transparent] [touch-action:manipulation] ' +
  `${transitionClasses} ${fieldFocusTransitionClasses} ${iconClasses}`;

/**
 * What a panel opening on a measured height does, apart from reading it.
 *
 * The height *is* animated, which looks like an exception to the rule against
 * moving things and is not — nothing is transformed, no text is resampled, and
 * the content does not shift relative to the panel it is in. The panel is a
 * window opening onto it, and `overflow-hidden` is what makes it one rather
 * than something that spills past the sheet's own corners on the way.
 *
 * The `motion-reduce` line is the one that gets forgotten. It was missing from
 * the Accordion for as long as there were two copies of this, which is a reader
 * who asked for less motion watching a section unfold anyway.
 */
const panelTravelClasses =
  '[transition:height_var(--neba-duration)_var(--neba-ease)] ' +
  'motion-reduce:[transition-duration:0ms] ' +
  'data-[starting-style]:h-0 data-[ending-style]:h-0';

/**
 * Room above what such a panel holds, taken back by a negative margin so the
 * body does not move.
 *
 * The panel clips at its padding box, and its body starts right at the panel's
 * top edge, because the trigger above has already paid for the space between
 * them. So whatever is drawn above the body's first child was cut off: the
 * focus ring of a link or a button, and a label floated onto a field's top
 * edge, which rises half its line box. The room is the largest of those, a
 * label at `xl`, as half of `floatLeadingValues` in `internal/notch.tsx`.
 *
 * The strip lies over the bottom of the trigger, so the panel lets the pointer
 * through and only what it holds takes it back. Without that, the strip would
 * take the trigger's clicks along its bottom edge. Base UI measures the panel's
 * `scrollHeight`, which counts the padding, so the height it animates to is
 * still the panel's whole height.
 */
const panelRoomClasses =
  'pt-[0.5625rem] -mt-[0.5625rem] pointer-events-none [&>*]:pointer-events-auto';

/**
 * A Base UI **Collapsible** panel: Collapsible itself, and the three agent
 * components built on the same primitive.
 *
 * Two constants rather than one taking the variable's name, because the height
 * is a class and Tailwind only ever sees a class written out literally. Base UI
 * names the measurement after the component that made it, so this is the whole
 * of what the two differ by.
 */
export const collapsiblePanelClasses = `h-(--collapsible-panel-height) overflow-hidden ${panelTravelClasses} ${panelRoomClasses}`;

/** And an **Accordion** section, which measures itself under its own name. */
export const accordionPanelClasses = `h-(--accordion-panel-height) overflow-hidden ${panelTravelClasses} ${panelRoomClasses}`;

/**
 * The trigger of one of those panels, named so the chevron inside it can read
 * its state. Base UI writes `data-panel-open` on the trigger and on nothing
 * under it, so a `data-[panel-open]:` variant on the chevron itself never
 * matched, and the chevron of every one of the five never turned.
 */
export const disclosureTriggerClasses = 'group/disclosure';

/**
 * The chevron at the end of that trigger, turned when the panel is open.
 *
 * Turned, not moved: a chevron is a glyph, so rotating it is the one allowance
 * the no-transform rule makes. Its ink is the caller's, since a trigger whose
 * text is already muted draws it in that.
 */
export const disclosureChevronClasses =
  'flex h-[1lh] shrink-0 items-center ' +
  '[transition:rotate_var(--neba-duration)_var(--neba-ease)] ' +
  'group-data-[panel-open]/disclosure:rotate-180';

/**
 * A block of text that arrived already formatted.
 *
 * What a tool was called with, what it answered, and the arguments an
 * [Approval](../components/agent/approval) is asking about are all the same
 * thing: a string somebody else laid out. Indented JSON, a stack trace and a
 * diff each mean something by where their lines break, so the block scrolls
 * rather than wraps — re-breaking those to fit a column is what turns an
 * argument list into a paragraph.
 *
 * It sits in the groove rather than on a tinted sheet, for the reason
 * `surfaceSlots` leaves a container's panel undyed: what is in here arrives
 * with its own colours, and a syntax palette was not chosen against an accent.
 *
 * No height is set. How tall a block may get is the component's decision, and
 * the two that draw one want different answers.
 */
export const preformattedClasses =
  'm-0 overflow-auto rounded-(--neba-radius-sm) bg-(--neba-groove) p-2 font-mono text-[0.9em]/[1.5] whitespace-pre';

/**
 * Text for a screen reader and nobody else: the sentence behind a bare number
 * on a Badge, the page number under a Pagination chevron, the file count a
 * FilePicker reports.
 *
 * Not `hidden`, not `display:none` and not `opacity:0` — the first two take the
 * text off the accessibility tree along with the screen, and the third leaves a
 * clickable ghost the size of the words. A 1px clipped box is the one form that
 * is invisible to a sighted reader and present to every other kind.
 */
export const srOnlyClasses =
  'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]';

/* ---------------------------------------------------------------------------
 * Colour slots
 *
 * These are inline styles rather than Tailwind arbitrary properties on purpose:
 * Tailwind only sees class names that appear literally in the source, so the
 * alternative is one hardcoded `[--n-fill:var(--neba-primary-fill)]` per family
 * per component. Generating the slots keeps adding a colour family down to one
 * entry in `NebaColor` plus its tokens in `styles.css`.
 * ------------------------------------------------------------------------- */

/**
 * Every slot a control reads, with the panel ladder dyed by the family.
 *
 * A control's surface *is* the thing being coloured, so it takes the tint. The
 * two light slots switch with the variant: light thrown onto a filled surface is
 * white; onto a tinted or bare one it has to be the accent, or the surface
 * washes out to grey.
 */
export function controlSlots(
  color: NebaColor,
  elevation: NebaElevation,
  variant: NebaVariant
): React.CSSProperties {
  const onFill = variant === 'solid';

  return {
    '--n-fill': `var(--neba-${color}-fill)`,
    '--n-fill-hover': `var(--neba-${color}-fill-hover)`,
    '--n-fill-active': `var(--neba-${color}-fill-active)`,
    '--n-on-solid': `var(--neba-${color}-on-solid)`,
    '--n-accent': `var(--neba-${color}-accent)`,
    '--n-soft': `var(--neba-${color}-soft)`,
    '--n-soft-hover': `var(--neba-${color}-soft-hover)`,
    '--n-soft-press': `var(--neba-${color}-soft-press)`,
    '--n-on-tint': `var(--neba-${color}-on-tint)`,
    '--n-panel': `var(--neba-${color}-panel)`,
    '--n-panel-hover': `var(--neba-${color}-panel-hover)`,
    '--n-panel-press': `var(--neba-${color}-panel-press)`,
    '--n-line': `var(--neba-${color}-line)`,
    '--n-line-hover': `var(--neba-${color}-line-hover)`,
    '--n-ring': `var(--neba-${color}-ring)`,
    '--n-glow': onFill ? 'var(--neba-glow-on-fill)' : `var(--neba-${color}-soft)`,
    '--n-flash': onFill ? 'var(--neba-flash-on-fill)' : `var(--neba-${color}-soft-press)`,
    '--n-elev': `var(--neba-shadow-${elevation})`,
    '--n-elev-hover': `var(--neba-shadow-${Math.min(elevation + 1, 4)})`,
    '--n-elev-press': `var(--neba-shadow-${Math.max(elevation - 1, 0)})`
  } as React.CSSProperties;
}

/**
 * The same slots with the panel ladder left *undyed* — the neutral
 * `--neba-panel*` steps rather than the family's own.
 *
 * This is what a container uses. A Box, a Card, a TextField or a Select popup
 * holds other people's content, and that content arrives with its own colours;
 * tinting the sheet under it puts every one of them on a background they were
 * not chosen against. So the family shows up in the hairline, the focus ring and
 * the caret, and the sheet stays white.
 */
export function surfaceSlots(color: NebaColor, elevation: NebaElevation): React.CSSProperties {
  return {
    '--n-accent': `var(--neba-${color}-accent)`,
    '--n-soft': `var(--neba-${color}-soft)`,
    '--n-soft-hover': `var(--neba-${color}-soft-hover)`,
    '--n-soft-press': `var(--neba-${color}-soft-press)`,
    '--n-on-tint': `var(--neba-${color}-on-tint)`,
    '--n-panel': 'var(--neba-panel)',
    '--n-panel-hover': 'var(--neba-panel-hover)',
    '--n-panel-press': 'var(--neba-panel-press)',
    '--n-line': `var(--neba-${color}-line)`,
    '--n-line-hover': `var(--neba-${color}-line-hover)`,
    '--n-ring': `var(--neba-${color}-ring)`,
    '--n-elev': `var(--neba-shadow-${elevation})`
  } as React.CSSProperties;
}

/* ---------------------------------------------------------------------------
 * Shared state treatments
 * ------------------------------------------------------------------------- */

/**
 * A `text` plate that carries its own bed.
 *
 * `--n-soft*` is a wash — an alpha of the family's accent — so what it actually
 * comes out as depends on whatever is painted behind it, and `--n-on-tint` is
 * solved for *one* wash over the page. A Badge, an Avatar and an AppLogo are
 * marks a caller puts **inside** other things, and the moment one lands on
 * something that is itself painted the sum is a bed nobody solved an ink for.
 * Measured, a `text` Badge read 3.9:1 on a selected row and **1.45:1** on a
 * filled surface — a Chip, a Button, a Card — which is not faint, it is gone.
 *
 * So the wash is laid on the page's own surface rather than on the caller's:
 * an opaque `background-color` with the wash as a one-stop gradient over it,
 * which is the arrangement Table uses for a row. The plate then reads exactly
 * what it always read on the page — 5.5:1 in light and 7.6:1 in dark — and
 * reads it on every bed, because there is no longer a bed to depend on.
 *
 * Nothing changes where these already worked: on the page the opaque colour
 * *is* what the wash resolved to. It is `--neba-surface` and not the parent's
 * sheet because an element cannot know what it was dropped into; the page is
 * the one answer that is always available and never wrong by much.
 *
 * The two declarations are in `styles.css`, under the same name. A gradient
 * whose two stops are one `var()` is the kind of thing the arbitrary-property
 * form can say and nobody can read.
 */
export const tintPlateClasses = 'neba-tint-plate';

/**
 * Disabled drops the colour family entirely. Fading the coloured surface would
 * still read as "this is the primary action", only blurrier.
 */
export const disabledClasses: Record<NebaVariant, string> = {
  solid: 'cursor-not-allowed bg-(--neba-disabled-bg) text-(--neba-disabled-fg) shadow-none',
  outline:
    'cursor-not-allowed border bg-transparent text-(--neba-disabled-fg) [border-color:var(--neba-disabled-border)] shadow-none',
  text: 'cursor-not-allowed bg-transparent text-(--neba-disabled-fg) shadow-none'
};

/**
 * The shell a field-shaped control is drawn on — a TextField's box and a
 * Select's trigger, which have to be indistinguishable or a form looks like two
 * different forms stacked on each other.
 *
 * The variants say the same three things they say on Button — filled, hairline,
 * bare — with one deliberate difference: `solid` does not flood the control with
 * `--n-fill`. What a field holds is user data, and a caret, a text selection, a
 * placeholder and a chosen option all have to stay legible on top of it, which
 * they are not on an accent fill.
 *
 * So the sheet is not dyed at all — `--n-panel` is the *undyed* acrylic, and the
 * three steps below it are opacity rather than tint. `solid` rests one step up
 * the ladder from `outline`, and hover and focus climb it; the colour family
 * shows up in the edge, the ring and the caret instead.
 */
export const fieldRestClasses: Record<NebaVariant, string> = {
  solid:
    `${surfaceClasses} ` +
    'text-(--neba-fg) bg-(--n-panel-hover) ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-solid)] ' +
    'hover:bg-(--n-panel-press) ' +
    'focus-within:bg-(--n-panel-press)',
  outline:
    `${surfaceClasses} ` +
    'border text-(--neba-fg) bg-(--n-panel) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)] ' +
    'hover:bg-(--n-panel-hover) hover:[border-color:var(--n-line-hover)] ' +
    'focus-within:bg-(--n-panel-hover) focus-within:[border-color:var(--n-ring)] ' +
    // Both at once, spelled out: `hover:` and `focus-within:` are one class
    // each, so which of them a pointer resting on a focused field gets is
    // decided by the order Tailwind generated them in. The hairline was
    // coming out a shade under the ring it is flush against.
    'focus-within:hover:[border-color:var(--n-ring)]',
  // No surface until it is wanted — the field in a table cell that only looks
  // like a field once you go near it.
  text:
    'text-(--neba-fg) bg-transparent ' +
    'hover:bg-(--n-soft) ' +
    'focus-within:bg-(--n-soft-hover) ' +
    'focus-within:hover:bg-(--n-soft-hover)'
};

/**
 * Read-only keeps the colour and the edge, goes flat, and drains most of the
 * saturation — the same axis Button uses. The caret and the text selection stay,
 * because a read-only field is still something you copy out of.
 */
export const fieldReadOnlyClasses: Record<NebaVariant, string> = {
  solid:
    `${surfaceClasses} ` +
    'text-(--neba-fg) bg-(--n-panel-hover) ' +
    '[box-shadow:var(--neba-plate-solid)] [filter:saturate(0.55)]',
  outline:
    `${surfaceClasses} ` +
    'border text-(--neba-fg) bg-(--n-panel) ' +
    '[border-color:var(--n-line)] [box-shadow:var(--neba-plate-glass)] [filter:saturate(0.55)]',
  text: 'text-(--neba-fg) bg-transparent [filter:saturate(0.55)]'
};

/**
 * Read-only keeps the shape and the edge but goes flat, loses its sheen and
 * drains most of the saturation. It reads as a label that happens to be
 * control-shaped, which is what a read-only control is.
 *
 * The desaturation is doing the work: with `elevation` defaulting to 0 there is
 * no drop shadow on a normal control either, so "flat" alone says nothing.
 *
 * The cursor is left to the component. A read-only button stops being something
 * you click; a read-only field is still something you select text out of.
 */
export const readOnlyFilterClasses = '[filter:saturate(0.55)]';

/**
 * The field shells again with the edge taken off, for a field whose label
 * stands on that edge — a `labelPlacement` of `notch` or `float`.
 *
 * The label needs a gap in the border, in the plate's top light and in the
 * focus ring at once, and none of the three can be cut; `internal/notch.tsx`
 * draws all of them instead, in pieces around the label. What the shell keeps
 * is the sheet: the fill and its hover and focus steps, the blur and the grain,
 * and the elevation, which is a shadow under the shell rather than a line along
 * its edge.
 *
 * `outline` keeps its `border` and makes it transparent, so the box is the size
 * it is with the label on top and nothing inside it moves between the two.
 */
export const fieldSheetClasses: Record<NebaVariant, string> = {
  solid:
    `${surfaceClasses} text-(--neba-fg) bg-(--n-panel-hover) [box-shadow:var(--n-elev)] ` +
    'hover:bg-(--n-panel-press) focus-within:bg-(--n-panel-press)',
  outline:
    `${surfaceClasses} border [border-color:transparent] text-(--neba-fg) bg-(--n-panel) ` +
    '[box-shadow:var(--n-elev)] hover:bg-(--n-panel-hover) focus-within:bg-(--n-panel-hover)',
  text: fieldRestClasses.text
};

/**
 * `fieldReadOnlyClasses` without the edge, and without the desaturation: that
 * goes on whichever element holds the notch, with `readOnlyFilterClasses`, so
 * the edge drains with the sheet. It is the shell on every field but a Select,
 * whose notch sits beside its trigger rather than in it — so the trigger and
 * the notch take it each, and never the frame around both, which a filter would
 * make the root of the trigger's backdrop blur.
 */
export const fieldSheetReadOnlyClasses: Record<NebaVariant, string> = {
  solid: `${surfaceClasses} text-(--neba-fg) bg-(--n-panel-hover)`,
  outline: `${surfaceClasses} border [border-color:transparent] text-(--neba-fg) bg-(--n-panel)`,
  text: 'text-(--neba-fg) bg-transparent'
};

/** `disabledClasses` without the edge. Only `outline` draws one to take off. */
export const fieldSheetDisabledClasses: Record<NebaVariant, string> = {
  solid: disabledClasses.solid,
  outline:
    'cursor-not-allowed border bg-transparent text-(--neba-disabled-fg) [border-color:transparent] shadow-none',
  text: disabledClasses.text
};

/**
 * The numbered square a source is cited by.
 *
 * Two components draw it — the rows of a [Sources] list and the mark an
 * [InlineCitation] leaves in a sentence — and they have to be the same object:
 * the whole arrangement is a reader seeing `2` in a paragraph and finding `2`
 * in the list, and two drawings of one number is two chances for the pair to
 * stop matching.
 *
 * Sized in `em` for the same reason. In the list it tracks the row's text; in a
 * paragraph it tracks the sentence it interrupts, whatever that sentence is set
 * at.
 */
export const citationMarkClasses =
  'inline-flex shrink-0 items-center justify-center rounded-[0.3em] min-w-[1.5em] px-[0.35em] py-[0.05em] bg-(--n-soft) text-[0.8em]/[1.6] font-semibold text-(--n-on-tint) tabular-nums';

/**
 * A small round × lit under the pointer: drawn in the full ink of the words
 * beside it, with a wash of that ink behind it while the pointer is on it.
 *
 * The ×s in a chip, an alert, a toast and a picker's trigger used to rest at
 * seven tenths of their ink and come up to all of it, which is a state carried
 * in `opacity` — the one axis the design language keeps for nothing. A wash is
 * a colour, the same `currentColor` wash a chat bubble's actions take, so it
 * reads on a solid sheet and a bare one alike.
 */
export const inkWashClasses =
  '[transition:background-color_var(--neba-duration)_var(--neba-ease)] ' +
  'not-disabled:hover:[background-color:color-mix(in_oklab,currentColor_16%,transparent)]';

/**
 * The × that removes a chip.
 *
 * Written once because two components draw it: Chip's own `onDelete`, and the
 * chips a multi-select Combobox puts inside its field. The second one is a Base
 * UI `Combobox.ChipRemove` rather than a plain button, so what is shared is the
 * class string and not the element — which is exactly the split the rest of
 * this file makes.
 *
 * Sized in `em` so it tracks the chip's label at every step of the scale, and
 * lit by `inkWashClasses` under the pointer.
 */
export const chipRemoveClasses =
  'relative ms-0.5 inline-flex shrink-0 items-center justify-center rounded-full ' +
  'size-[1.15em] cursor-pointer ' +
  // Drawn at the size of the word beside it, pressed at the size of a finger.
  `${hitAreaClasses} ` +
  inkWashClasses +
  ' focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-1 ' +
  'disabled:cursor-not-allowed';

/**
 * The × in the corner of a sheet: a Dialog's, a Popover's, a Drawer's and a
 * Tour step's. Four components drew it from four copies of this string.
 *
 * It is 1.6em across, which at the sheets' own body size is about 20 pixels, so
 * it carries the invisible target the other small controls do.
 */
export const sheetCloseClasses =
  'relative flex size-[1.6em] shrink-0 cursor-pointer items-center justify-center ' +
  `rounded-full text-(--neba-muted-fg) ${hitAreaClasses} ` +
  '[&_svg]:size-[1.1em] [&_svg]:shrink-0 ' +
  '[transition:background-color_var(--neba-duration)_var(--neba-ease),color_var(--neba-duration)_var(--neba-ease)] ' +
  'hover:bg-(--n-soft) hover:text-(--neba-fg) ' +
  'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2';

/** `false`, `null`, `undefined` and `''` all mean "this slot is not filled". */
export function hasContent(node: React.ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== '';
}

/**
 * A number is pixels; a string is already a CSS length, and nothing at all
 * stays nothing.
 *
 * The one rule the library makes about a length a caller writes: `width={240}`
 * and `width="15rem"` are both accepted and the number is never guessed at. It
 * lives here rather than in whichever component needed it first because a
 * second copy would eventually disagree about `0` — which is falsy, and is a
 * length.
 */
export function toLength(value: number | string | undefined): string | undefined {
  if (value === undefined || value === null) return undefined;

  return typeof value === 'number' ? `${value}px` : value;
}

/** The four units a length prop is allowed to be written in. */
const LENGTH = /^\s*(-?[\d.]+)\s*(px|rem|em|%)\s*$/;

/**
 * Which of the four units a length is written in, or `undefined` for a string
 * `toPixels` would not read. The same test `toPixels` makes, without converting:
 * converting a `rem` reads the root's font size, which is a style read, and a
 * render that only needs to know *whether* something is a length has no reason
 * to make one.
 */
export function lengthUnit(value: string): 'px' | 'rem' | 'em' | '%' | undefined {
  const match = LENGTH.exec(value);

  if (!match || Number.isNaN(Number(match[1]))) return undefined;

  return match[2] as 'px' | 'rem' | 'em' | '%';
}

/**
 * The other direction: a CSS length a caller wrote, as the number a drag can do
 * arithmetic on.
 *
 * `toLength` is what a component hands the browser; this is what it needs back
 * the moment a gesture has to clamp against the value — a Sidebar's `minWidth`,
 * a Panes' `maxSize`. Both wrote their own, and the copies disagreed: one of
 * them resolved `em` against the document root, which is what `rem` means, so a
 * `minWidth="2em"` on a sidebar with type of its own came out wrong.
 *
 * `percentOf` is what a percentage is a percentage *of*, because that differs:
 * a Sidebar is bounded against the window and a pane against the split it sits
 * in. `relativeTo` is the element `em` is measured against — its own font size,
 * which is the whole difference between the two units.
 *
 * A bare number is deliberately **not** handled. It means pixels on one of them
 * and a percentage on the other, and that is a question about the prop rather
 * than about the length.
 */
export function toPixels(
  value: string,
  options: { percentOf: number; relativeTo?: Element | null }
): number | undefined {
  const match = LENGTH.exec(value);

  if (!match) return undefined;

  const amount = Number(match[1]);

  if (Number.isNaN(amount)) return undefined;

  switch (match[2]) {
    case 'px':
      return amount;
    case '%':
      return (options.percentOf * amount) / 100;
    case 'em':
      return amount * fontSize(options.relativeTo);
    default:
      return amount * fontSize(typeof document === 'undefined' ? null : document.documentElement);
  }
}

/** An element's own type size, in pixels, with the browser's default as the floor. */
function fontSize(element: Element | null | undefined): number {
  if (!element || typeof getComputedStyle === 'undefined') return 16;

  return parseFloat(getComputedStyle(element).fontSize) || 16;
}

/** Joins class name fragments, dropping the empty ones. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
