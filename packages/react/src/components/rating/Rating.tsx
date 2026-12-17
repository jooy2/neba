'use client';

import * as React from 'react';
import { StarIcon, StarOutlineIcon } from '../../internal/icons.js';
import { fillMessage, ratingMessages, useMessages } from '../../internal/i18n.js';
import {
  controlSlots,
  cx,
  focusWithinRingClasses,
  gapClasses,
  iconSizeClasses,
  radiusClasses,
  srOnlyClasses,
  transitionClasses
} from '../../internal/styles.js';
import type { NebaColor, NebaSize } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useFieldsetDisabled } from '../../internal/fieldset.js';

export interface RatingProps extends Omit<
  React.ComponentPropsWithoutRef<'div'>,
  'color' | 'defaultValue' | 'onChange'
> {
  /** How much is rated. Use with `onValueChange` for a controlled Rating. */
  value?: number;
  /**
   * Where an uncontrolled Rating starts.
   * @default 0
   */
  defaultValue?: number;
  /** Called with the new score. `0` is what a cleared Rating reports. */
  onValueChange?: (value: number) => void;
  /**
   * How many stars there are, and therefore the highest score.
   * @default 5
   */
  count?: number;
  /**
   * The smallest step that can be *chosen*, as a fraction of one star — `0.5`
   * gives half stars, `1` whole ones. Anything outside `0 < precision <= 1`
   * falls back to `1`.
   *
   * It bounds what a reader can pick and nothing else: a `value` of `4.3` is
   * drawn as four stars and a third at every precision, because an average is
   * not a choice and rounding it to the nearest half would be reporting a
   * different number from the one it was handed.
   * @default 1
   */
  precision?: number;
  /** The glyph a filled star is drawn with. */
  icon?: React.ReactNode;
  /** And the one an empty star is drawn with. Has to be the same shape. */
  emptyIcon?: React.ReactNode;
  /**
   * Choosing the score that is already chosen clears it back to `0`.
   * @default true
   */
  clearable?: boolean;
  /**
   * Shows the score without letting it be changed — a product's average, a
   * rating somebody else left.
   *
   * This is the one `readOnly` in the library that does not drain the
   * saturation, because it is not a control being held still: there are no
   * inputs at all, and what is left is a picture of a number. A row of grey
   * stars would say the score itself was unavailable.
   * @default false
   */
  readOnly?: boolean;
  /** Unavailable. Drops the colour family for neutral grey. */
  disabled?: boolean;
  /**
   * Identifies the value when a form is submitted. Without one a Rating
   * submits nothing, and `required` has nothing to hold back.
   */
  name?: string;
  /** A form will not submit until a star has been chosen. */
  required?: boolean;
  /** Height of one star, on the standalone-glyph ladder. @default 'md' */
  size?: NebaSize;
  /**
   * Semantic colour role. `warning` by default — the amber a star is expected
   * to be — rather than `primary`, which is the one place in the library a
   * component's default colour is chosen by what the object is instead of by
   * what it means.
   * @default 'warning'
   */
  color?: NebaColor;
  /**
   * Which language the accessible names are written in — a BCP 47 tag such as
   * `ko`, `pt-BR` or `zh-Hant`. Unsupported tags fall back to English.
   */
  locale?: string;
  /** Names the whole control. Defaults to the `locale`'s word for "Rating". */
  label?: string;
  /**
   * What one star, and the whole control once it is read only, is called.
   * Defaults to the `locale`'s way of saying "3 out of 5".
   */
  valueLabel?: (value: number, count: number) => string;
}

/**
 * The box one copy of the glyph is drawn in. Both copies get exactly this, or
 * the clipped one would not line up with the outline underneath it.
 */
const starClasses = 'flex items-center justify-center';

/** `gapClasses` as lengths, for the target that reaches into the gap between two stars. */
const starGapValues: Record<NebaSize, string> = {
  xs: '0.25rem',
  sm: '0.375rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.625rem'
};

/**
 * A score out of five, as a row of stars.
 *
 * Underneath an interactive Rating is a radio group of real `<input>`s, one per
 * choosable score, each visually hidden under the half-star it stands for. That
 * is the whole accessibility argument: a rating *is* "exactly one of these", so
 * it gets one tab stop for the row, arrow keys within it, `aria-checked` on the
 * one that is taken, and a value in a form submission — none of which a row of
 * `<button>`s or a `<div>` with a click handler would have.
 *
 * The fraction is drawn by laying the filled star over the empty one and
 * clipping it to a percentage of the width. Nothing is transformed and no glyph
 * is scaled, so a half star is the left half of exactly the star beside it. The
 * clip runs from the inline start, so it fills from the right under RTL without
 * anything being told to.
 *
 * `readOnly` is a different component in the same clothes: no inputs, no radio
 * group, and one `role="img"` carrying the score as a sentence. A star display
 * that keeps twenty focusable radios is twenty tab stops on a page that was
 * only reporting a number.
 */
export const Rating = React.forwardRef<HTMLDivElement, RatingProps>(function Rating(rawProps, ref) {
  const {
    value: valueProp,
    defaultValue = 0,
    onValueChange,
    count = 5,
    precision = 1,
    icon,
    emptyIcon,
    clearable = true,
    readOnly = false,
    disabled: disabledProp,
    name: nameProp,
    required = false,
    size = 'md',
    color = 'warning',
    locale,
    label,
    valueLabel,
    className,
    style,
    onPointerLeave,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'locale']);
  const disabled = useFieldsetDisabled(disabledProp);

  const messages = useMessages(ratingMessages, locale);
  /* The stars are native radios, and a shared `name` is what makes them one
     group: one Tab stop, and arrow keys that move between them. So an unnamed
     Rating still gives them a name, but ties them to no form, because that
     generated name was being submitted as a field called `«r3»`. Radios with
     the same name and no form are still one group. */
  const generatedName = React.useId();
  const name = nameProp ?? generatedName;
  const formless = nameProp === undefined ? `${generatedName}-no-form` : undefined;

  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const controlled = valueProp !== undefined;
  const value = controlled ? valueProp : uncontrolled;

  // What the pointer is currently promising, which is not the value until it is
  // clicked. `null` is "the pointer is not on the row", not "zero stars".
  const [hovered, setHovered] = React.useState<number | null>(null);

  const stars = Math.max(1, Math.floor(count));
  // A `precision` that is not one over a whole number is taken to the nearest
  // that is, so `0.4` is thirds: stepped by `0.4` itself, a star's last part
  // scored past the star and the last star's past `count`.
  const stepsPerStar = Math.max(
    1,
    Math.round(1 / (precision > 0 && precision <= 1 ? precision : 1))
  );

  const shown = Math.max(0, Math.min(stars, hovered ?? value));

  const describe = React.useCallback(
    (score: number) =>
      valueLabel
        ? valueLabel(score, stars)
        : score <= 0
          ? messages.empty
          : // `String` rather than `Intl.NumberFormat`: a format that depends
            // on the runtime's own locale is text that differs between the
            // server that rendered it and the browser that hydrated it. Rounded
            // to one decimal first, because a read-only score is often an
            // average, and `13 / 3` read out whole is sixteen digits.
            fillMessage(messages.value, {
              value: String(Math.round(score * 10) / 10),
              max: String(stars)
            }),
    [valueLabel, stars, messages]
  );

  const change = (next: number) => {
    if (!controlled) {
      setUncontrolled(next);
    }

    onValueChange?.(next);
  };

  const marks = Array.from({ length: stars }, (_, index) => {
    // How much of *this* star is filled, from 0 to 1.
    const fill = Math.max(0, Math.min(1, shown - index));

    return (
      <span
        key={index}
        className={cx(
          'relative inline-flex shrink-0',
          iconSizeClasses[size],
          radiusClasses.xs,
          readOnly || disabled ? '' : focusWithinRingClasses
        )}
      >
        <span
          className={
            starClasses +
            ' ' +
            iconSizeClasses[size] +
            ' ' +
            (disabled ? 'text-(--neba-disabled-fg)' : 'text-(--n-empty)')
          }
        >
          {emptyIcon ?? <StarOutlineIcon />}
        </span>

        {/* The filled copy, clipped to the fraction. `inset-inline-start` and a
            width, rather than a `clip-path` with a percentage in it, because
            the inner star has to keep its own full width or the glyph would be
            squashed into the visible part instead of cropped by it.

            The width travels rather than jumping. It is the same width on the
            same element either way — nothing is scaled and no glyph is
            resampled — so the fill wipes across the star the pointer is on and
            the ones it passed on the way, which is the only thing on the control
            that says how far the reader has got. */}
        <span
          aria-hidden="true"
          className={cx(
            'pointer-events-none absolute inset-y-0 start-0 overflow-hidden',
            '[transition:width_var(--neba-duration)_var(--neba-ease)]'
          )}
          style={{ width: `${fill * 100}%` }}
        >
          <span
            className={
              starClasses +
              ' ' +
              iconSizeClasses[size] +
              ' ' +
              (disabled ? 'text-(--neba-disabled-fg)' : 'text-(--n-fill)') +
              ' ' +
              transitionClasses
            }
          >
            {icon ?? <StarIcon />}
          </span>
        </span>

        {readOnly
          ? null
          : Array.from({ length: stepsPerStar }, (_, part) => {
              const score = Number((index + (part + 1) / stepsPerStar).toFixed(4));

              return (
                <label
                  key={score}
                  className={
                    // Pressed at a finger's height, and across into the gap
                    // between two stars. A half star's two targets meet in the
                    // middle, so those only grow up and down.
                    'neba-hit-row absolute inset-y-0 ' +
                    (disabled ? 'cursor-not-allowed' : 'cursor-pointer')
                  }
                  style={
                    {
                      insetInlineStart: `${(part * 100) / stepsPerStar}%`,
                      width: `${100 / stepsPerStar}%`,
                      '--n-hit-gap': stepsPerStar === 1 ? starGapValues[size] : undefined
                    } as React.CSSProperties
                  }
                  onPointerEnter={() => {
                    if (!disabled) {
                      setHovered(score);
                    }
                  }}
                >
                  <input
                    type="radio"
                    className={srOnlyClasses}
                    name={name}
                    form={formless}
                    value={score}
                    checked={value === score}
                    disabled={disabled}
                    required={required}
                    aria-label={describe(score)}
                    onChange={() => change(score)}
                    // Clearing cannot ride on `change`: clicking a radio that is
                    // already checked fires a click and no change at all, and
                    // that click is exactly the gesture being listened for.
                    onClick={() => {
                      if (clearable && value === score) {
                        change(0);
                      }
                    }}
                  />
                </label>
              );
            })}
      </span>
    );
  });

  const classNames = cx(
    'inline-flex items-center align-middle',
    gapClasses[size],
    disabled ? 'cursor-not-allowed' : '',
    className ?? ''
  );

  const styles = {
    ...controlSlots(color, 0, 'solid'),
    // An empty star is not a disabled one and not a hairline. On a Rating a
    // reader sets, it is the state of a control, and WCAG 1.4.11 asks 3:1 of
    // that against the page: at the muted ink's 80% it clears it in both
    // themes, where 40% came to 1.7:1 on white. A `readOnly` Rating is a
    // picture of a value named in words, and keeps the ghost of the star
    // beside it, strong enough to read as a shape and no more.
    '--n-empty': readOnly
      ? 'color-mix(in oklab, var(--neba-muted-fg) 40%, transparent)'
      : 'color-mix(in oklab, var(--neba-muted-fg) 80%, transparent)',
    ...style
  } as React.CSSProperties;

  if (readOnly) {
    return (
      <div
        ref={ref}
        role="img"
        aria-label={describe(Math.max(0, Math.min(stars, value)))}
        className={classNames}
        style={styles}
        onPointerLeave={onPointerLeave}
        {...props}
      >
        {marks}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label ?? messages.label}
      aria-disabled={disabled || undefined}
      aria-required={required || undefined}
      className={classNames}
      style={styles}
      onPointerLeave={(event) => {
        setHovered(null);
        onPointerLeave?.(event);
      }}
      {...props}
    >
      {marks}
    </div>
  );
});
