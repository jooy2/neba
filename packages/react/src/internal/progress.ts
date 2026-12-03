/**
 * What the three progress indicators share.
 *
 * `ProgressLinear`, `ProgressCircular` and `ProgressBox` are three different
 * shapes answering one question — how far along is this, and is it moving at
 * all — so the parts that are *not* the shape belong here: the colour slots,
 * the size ladders, and the arithmetic that turns `value`/`min`/`max` into a
 * fraction.
 *
 * The shapes themselves are all that is left in each component, which is the
 * point: they are the only thing that genuinely differs.
 *
 * `Meter` reads three of these too — the colour slots, the bar's thickness and
 * the fraction — because it is the same groove with different semantics, and a
 * meter whose `md` were a pixel off the progress bar's would be visible the
 * first time a page carried both.
 */

import type * as React from 'react';
import type { NebaColor, NebaSize, NebaThreshold } from '../types.js';

/**
 * Which family a reading has earned.
 *
 * A `Meter` and a `GaugeChart` both answer this and had a copy each, which is
 * the arrangement this folder exists to end: two implementations of "which band
 * is this number in" is two chances to disagree about a boundary, on the two
 * components a dashboard is most likely to draw side by side.
 *
 * Written as a scan rather than a sort so the array is read in the order it was
 * given: thresholds are meant to be listed in ascending order, and silently
 * reordering them would hide the one call site that did not.
 */
export function thresholdColor(
  value: number,
  color: NebaColor,
  thresholds: readonly NebaThreshold[] | undefined
): NebaColor {
  if (!thresholds || thresholds.length === 0) return color;

  let current = color;

  for (const threshold of thresholds) {
    if (value >= threshold.from) current = threshold.color;
  }

  return current;
}

/**
 * The props all three indicators take.
 *
 * Declared once and extended rather than copied three times, because the whole
 * claim being made is that these are the same component in three shapes: a
 * `value` of `null` has to mean the same thing on a bar, a ring and a row of
 * plates, or the trio is three components that happen to share a prefix.
 */
export interface ProgressSharedProps extends Omit<
  React.ComponentPropsWithoutRef<'div'>,
  'color' | 'children'
> {
  /**
   * How far along, between `min` and `max`.
   *
   * `null` — the default — is the indeterminate case: something is happening
   * and nobody knows how much of it is left. That is the default on purpose. An
   * indicator that has not been told a value should say so rather than draw an
   * empty bar, which is a claim that no progress has been made.
   * @default null
   */
  value?: number | null;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** A name for what is loading. Read out with the value by a screen reader. */
  label?: React.ReactNode;
  /**
   * Shows the value as text beside the shape. Percentage of the range unless
   * `format` says otherwise.
   * @default false
   */
  showValue?: boolean;
  /**
   * How to format the value when it is shown — `Intl.NumberFormat` options, so
   * bytes and currencies work as well as plain numbers. Without it the value is
   * a percentage of `min`…`max`, which is the only formatting that holds for a
   * range nobody described.
   */
  format?: Intl.NumberFormatOptions;
  /**
   * The language the value is written in, as a BCP 47 tag such as `de-DE`. Left
   * out, it is a provider's `locale`, and then the reader's runtime, which a
   * server and a browser do not always share.
   */
  locale?: string;
}

/**
 * The slots a progress indicator reads.
 *
 * A progress bar *is* the thing being coloured — unlike a Box, which holds
 * other people's content — so the fill is the family's own. There is no
 * elevation ladder here on purpose: an indicator is drawn into the surface it
 * sits on, the way a groove is cut into a sheet, and a groove does not float.
 */
export function progressSlots(color: NebaColor): React.CSSProperties {
  return {
    '--n-fill': `var(--neba-${color}-fill)`,
    '--n-accent': `var(--neba-${color}-accent)`,
    '--n-soft': `var(--neba-${color}-soft)`,
    '--n-soft-hover': `var(--neba-${color}-soft-hover)`,
    '--n-soft-press': `var(--neba-${color}-soft-press)`,
    '--n-line': `var(--neba-${color}-line)`
  } as React.CSSProperties;
}

/**
 * How thick the linear track is.
 *
 * Its own ladder rather than a fraction of `controlHeightClasses`: a bar is not
 * a control you can put a label inside, and at `md` it wants to be the weight of
 * a rule between two paragraphs, not a third of a button.
 */
export const barThicknessClasses: Record<NebaSize, string> = {
  xs: 'h-0.5',
  sm: 'h-[3px]',
  md: 'h-1',
  lg: 'h-1.5',
  xl: 'h-2'
};

/**
 * How thick the line is, when a caller says so rather than the ladder.
 *
 * In pixels, because that is what the ring's arithmetic already works in and a
 * bar and a ring should not take the number two different ways. `size` still
 * decides everything else — the type scale beside the shape, the ring's
 * diameter — so this is the one measurement pulled out of the step rather than
 * a second size ladder.
 */
export type ProgressThickness = number;

/**
 * The diameter of the ring, in pixels.
 *
 * Numbers rather than classes because the same value has to reach the SVG's
 * `viewBox` arithmetic, and a ring is one of the few things in the library that
 * cannot be described by a Tailwind class alone.
 *
 * They land just under the control ladder at every step — a `md` ring is 20px
 * inside a 32px control — so a spinner dropped into a button, a field or a
 * table row never makes the row taller than it already was.
 */
export const ringDiameters: Record<NebaSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 26,
  xl: 32
};

/** The ring's stroke, thickening with the ring so the hole stays in proportion. */
export const ringStrokes: Record<NebaSize, number> = {
  xs: 1.5,
  sm: 1.75,
  md: 2,
  lg: 2.5,
  xl: 3
};

/** One plate of a `ProgressBox`, on the tick ladder — an indicator, not a control. */
export const plateSizeClasses: Record<NebaSize, string> = {
  xs: 'size-2',
  sm: 'size-2.5',
  md: 'size-3',
  lg: 'size-4',
  xl: 'size-5'
};

/** The corner cut off a plate: the same ~30% the tick boxes use. */
export const plateRadiusClasses: Record<NebaSize, string> = {
  xs: 'rounded-[0.1875rem]',
  sm: 'rounded-[0.25rem]',
  md: 'rounded-[0.28125rem]',
  lg: 'rounded-[0.375rem]',
  xl: 'rounded-[0.4375rem]'
};

/** Between the plates. Tight — they are one object, not a row of squares. */
export const plateGapClasses: Record<NebaSize, string> = {
  xs: 'gap-1',
  sm: 'gap-1',
  md: 'gap-1.5',
  lg: 'gap-1.5',
  xl: 'gap-2'
};

/**
 * `value` as a fraction of the range, or `null` when there is nothing to say.
 *
 * `null` is the indeterminate case and it is the default: a component that has
 * not been told how far along it is should say so, not draw an empty bar that
 * looks like zero progress.
 *
 * The clamp is not defensive programming for its own sake — `value` usually
 * arrives from a division somewhere, and a bar that renders 140% wide because
 * one request finished twice is a worse bug than a bar that sits full.
 */
export function progressFraction(
  value: number | null | undefined,
  min: number,
  max: number
): number | null {
  // `Infinity` is not a reading either. It clamped to a full bar while Base UI
  // announced it as no value at all.
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }

  // Written so a range bound that is not a number fails it too: `NaN <= min`
  // is false, and the share came out as `NaN` rather than as no reading.
  if (!(max > min)) {
    return null;
  }

  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/**
 * The class a progress indicator's or a meter's label is drawn with.
 *
 * Each of the four draws its label itself rather than through Base UI's
 * `Label` part. That part draws the same `<span role="presentation">`, and
 * then tells the root its id from a layout effect, so the root only wrote
 * `aria-labelledby` in a second commit after every mount and every hydration,
 * and a server render named nothing. The id is known while rendering, from
 * `useId`, so the component writes it on both elements in the first one.
 */
export const progressLabelClasses = 'min-w-0 truncate text-(--neba-fg)';

/**
 * The status attribute Base UI's progress parts carry, for the label a
 * progress indicator draws itself: `data-indeterminate` without a fraction,
 * `data-complete` at the top of the range, and `data-progressing` below it.
 */
export function progressStatusAttribute(
  fraction: number | null,
  value: number | null | undefined,
  max: number
): Record<string, ''> {
  if (fraction === null || value === null || value === undefined) {
    return { 'data-indeterminate': '' };
  }

  return value >= max ? { 'data-complete': '' } : { 'data-progressing': '' };
}

/**
 * What the value reads as, both on screen and to a screen reader.
 *
 * Without `format` it is the share of the range as a whole percent, computed
 * from the fraction — so step 3 of 4 reads "75%" — and written the same way in
 * every language. (Base UI's own default is that share too, in the locale's
 * percent style.) A caller who passed `format` gets Base UI's formatted string
 * instead, because at that point they have said what the number means.
 */
export function progressText(
  fraction: number | null,
  formatted: string | null,
  hasFormat: boolean
): string | null {
  if (fraction === null) {
    return null;
  }

  return hasFormat ? formatted : `${Math.round(fraction * 100)}%`;
}

/**
 * The same string, shaped for Base UI's `getAriaValueText`.
 *
 * `undefined` when there is no value, which hands the indeterminate case back
 * to Base UI — it already announces "indeterminate progress", and re-inventing
 * that here would be one more English string the library has to own.
 */
export function progressAriaText(
  fraction: number | null,
  hasFormat: boolean
): ((formatted: string | null) => string) | undefined {
  if (fraction === null) {
    return undefined;
  }

  return (formatted) => progressText(fraction, formatted, hasFormat) ?? '';
}
