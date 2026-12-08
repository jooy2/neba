'use client';

import * as React from 'react';
import { Slider as BaseUISlider } from '@base-ui/react/slider';
import {
  cx,
  hasContent,
  metaTextClasses,
  surfaceClasses,
  transitionClasses
} from '../../internal/styles.js';
import { WidthSizer } from '../../internal/sizer.js';
import type {
  NebaColor,
  NebaFieldSlot,
  NebaOrientation,
  NebaSize,
  NebaSlots
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useFieldsetDisabled } from '../../internal/fieldset.js';
import { useIntlLocale } from '../../internal/media.js';
import { fillMessage, sliderMessages, useMessages } from '../../internal/i18n.js';

type BaseSliderProps = Omit<
  React.ComponentPropsWithoutRef<typeof BaseUISlider.Root>,
  'className' | 'style' | 'render' | 'children' | 'orientation'
>;

/**
 * The parts a Slider draws behind its root.
 *
 * `control` is the whole strip a press lands on, which is deliberately taller
 * than the `track` drawn inside it. There is no `error`: a slider always has a
 * value in range, so there is nothing for one to say.
 */
export type SliderSlot = Exclude<NebaFieldSlot, 'error'> | 'track' | 'indicator' | 'thumb' | 'mark';

/** One labelled point on the track. */
export interface SliderMark {
  /** Where it sits, in the slider's own units. */
  value: number;
  /** What is written under it. A mark with no label is a tick on its own. */
  label?: React.ReactNode;
}

export interface SliderProps extends BaseSliderProps {
  /** @default 'md' */
  size?: NebaSize;
  /** @default 'primary' */
  color?: NebaColor;
  /**
   * Which way the slider runs. A vertical slider takes the height it is given,
   * through `className` or `style`, and is 10rem tall where it is given none.
   * @default 'horizontal'
   */
  orientation?: NebaOrientation;
  /** The label above the track. */
  label?: React.ReactNode;
  /** Helper text below the track. */
  description?: React.ReactNode;
  /**
   * Shows the current value beside the label. Pass a function to format it —
   * the raw numbers and Base UI's already-localised strings are both handed in.
   * @default false
   */
  showValue?:
    boolean | ((formatted: readonly string[], values: readonly number[]) => React.ReactNode);
  /**
   * Points named along the track: `1 / 100 / 250 / 500` under a count, or
   * "realistic" and "abstract" at the two ends of a style axis.
   *
   * An array is the marks, each at its own `value`, and a mark with no `label`
   * is a tick on its own. `true` is a tick at every `step`, which is worth
   * pairing with a step you chose — the default `step={1}` over the default
   * range is a hundred and one of them, and past a hundred steps none are drawn.
   *
   * A mark is read by the eye and not by a screen reader: the value is already
   * announced by the thumb, and a second reading of the same numbers is noise.
   * @default false
   */
  marks?: boolean | readonly SliderMark[];
  /**
   * Names each thumb, by its index. A range slider's two thumbs are otherwise
   * both named by `label`, which leaves a screen reader two controls called the
   * same thing: `(index) => (index === 0 ? 'Minimum price' : 'Maximum price')`.
   */
  getAriaLabel?: (index: number) => string;
  /**
   * What a thumb's value is read out as. Handed the value as the slider shows
   * it, the number itself and the thumb's index — the way to say "20 dollars"
   * rather than "20". A range's thumbs are otherwise read with which end they
   * are, in the `locale`'s words.
   */
  getAriaValueText?: (formattedValue: string, value: number, index: number) => string;
  /** Class names for the root: the column holding the label, the strip and the
   * line under it. The parts behind it are `classNames`. */
  className?: string;
  /**
   * Class names for the parts behind the root — the strip, the rail, the fill,
   * a thumb, a mark.
   */
  classNames?: NebaSlots<SliderSlot>;
  style?: React.CSSProperties;
}

/**
 * Track thickness and thumb diameter.
 *
 * The thumb is deliberately far bigger than the track — it is the only part of
 * the control you can actually hit, and a thumb sized to match a 6px rail is a
 * thumb nobody catches on a touchscreen.
 */
const trackThicknessClasses: Record<NebaSize, string> = {
  xs: 'h-1',
  sm: 'h-1.5',
  md: 'h-1.5',
  lg: 'h-2',
  xl: 'h-2.5'
};

const verticalThicknessClasses: Record<NebaSize, string> = {
  xs: 'w-1',
  sm: 'w-1.5',
  md: 'w-1.5',
  lg: 'w-2',
  xl: 'w-2.5'
};

const thumbSizeClasses: Record<NebaSize, string> = {
  xs: 'size-3',
  sm: 'size-3.5',
  md: 'size-4',
  lg: 'size-5',
  xl: 'size-6'
};

/**
 * The control is taller than the track it holds so that the whole strip is a
 * pointer target, not just the rail. Base UI presses the track wherever you
 * click, and a 6px hit area would make that unusable.
 */
const trackBoxHeightClasses: Record<NebaSize, string> = {
  xs: 'h-4',
  sm: 'h-4.5',
  md: 'h-5',
  lg: 'h-6',
  xl: 'h-7'
};

const trackBoxWidthClasses: Record<NebaSize, string> = {
  xs: 'w-4',
  sm: 'w-4.5',
  md: 'w-5',
  lg: 'w-6',
  xl: 'w-7'
};

/**
 * The rail is the family at its faintest, the indicator is the fill. Both are
 * pills for the same reason the Switch's track is: this is a groove something
 * travels along, not a sheet.
 */
// The `neba-slider-*` names are hooks for the forced-colours block in `styles.css`.
const railClasses = 'neba-slider-rail rounded-full bg-(--n-soft)';
const indicatorClasses = `neba-slider-indicator rounded-full bg-(--n-fill) ${transitionClasses}`;

/**
 * The thumb is a disc of the same acrylic every other surface is made of, and it
 * grows a ring on hover and focus rather than growing itself — the no-transform
 * rule is not relaxed just because this particular part has no label on it.
 */
const thumbClasses =
  'neba-slider-thumb rounded-full border bg-(--neba-surface) ' +
  surfaceClasses +
  ' [border-color:var(--n-line-hover)] ' +
  'cursor-grab select-none active:cursor-grabbing ' +
  transitionClasses +
  ' focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2';

/**
 * The thumb's shadow, at rest and under the pointer, and while a drag holds it.
 *
 * The ring is the last shadow in the list and the top light stays before it:
 * a list that swapped the plate for the ring took the light off the disc the
 * moment the pointer reached it. Which thumb a drag holds is the root's
 * `activeThumbIndex`, read in JS, because the `data-dragging` Base UI writes is
 * the root's and is on every thumb of a range at once. A drag is a press, so
 * its ring lands at once and drains back when it is let go; the doubled class
 * is what beats the house transition's duration.
 */
const thumbShadowClasses =
  '[box-shadow:var(--neba-shadow-1),var(--neba-plate-glass)] ' +
  'hover:[box-shadow:var(--neba-shadow-2),var(--neba-plate-glass),0_0_0_4px_var(--n-soft)]';
const heldThumbShadowClasses =
  '[box-shadow:var(--neba-shadow-1),var(--neba-plate-glass),0_0_0_6px_var(--n-soft-hover)] ' +
  '[&.neba-slider-thumb]:[transition-duration:0ms]';

/**
 * Disabled is the three parts in the disabled tokens a Button uses, not the
 * slider faded: `opacity` is the one axis the design language keeps off every
 * state, since it takes the label and the marks down with the control.
 */
const disabledRailClasses = 'neba-slider-rail rounded-full bg-(--neba-disabled-bg)';
const disabledIndicatorClasses = 'neba-slider-indicator rounded-full bg-(--neba-disabled-fg)';
const disabledThumbClasses =
  'neba-slider-thumb rounded-full border bg-(--neba-surface) ' +
  surfaceClasses +
  ' [border-color:var(--neba-disabled-border)] shadow-none';

/**
 * The marks a `marks` of `true` stands for: one at every step.
 *
 * Floored at the step rather than counted up by it, so an axis whose range is
 * not a whole number of steps still lands its last mark on a real value. The
 * ceiling is what stops a `step` of `0.01` from putting ten thousand elements
 * in the document; past it the caller is asked for the list they meant.
 */
const MAX_STEP_MARKS = 100;

function stepMarks(min: number, max: number, step: number): SliderMark[] {
  const span = max - min;

  if (!(step > 0) || !(span > 0) || span / step > MAX_STEP_MARKS) return [];

  // The epsilon is a floating-point guard: 0.6 / 0.1 is 5.999999999999999,
  // which floored drops the mark at the top of the range.
  const count = Math.floor(span / step + 1e-9);

  // `min + index * step` rather than an accumulator: adding 0.1 to itself ten
  // times does not reach 1, and a mark that misses its own value by a
  // rounding error lands a pixel off the thumb that stops on it.
  return Array.from({ length: count + 1 }, (_, index) => ({ value: min + index * step }));
}

/**
 * Where a mark sits along the track, as a percentage of the range.
 *
 * The two insets are the ones Base UI moves its own thumb with, so a mark and
 * the thumb that reaches it are measured from the same edge — including under
 * RTL, where `inset-inline-start` flips and the arithmetic does not have to.
 */
function markPosition(mark: SliderMark, min: number, max: number, vertical: boolean) {
  const percent = ((mark.value - min) / (max - min)) * 100;

  return vertical ? { insetBlockEnd: `${percent}%` } : { insetInlineStart: `${percent}%` };
}

/**
 * A mark is centred by a flex box with no size on the axis it sits on: a child
 * wider than its container overflows it equally on both sides, which centres
 * the label on the value without a `translate` and without the sign flip one
 * would need under RTL.
 */
const markStackClasses = 'absolute flex text-(--neba-muted-fg)';
const tickClasses = 'shrink-0 rounded-full bg-(--neba-border)';

/**
 * Which end of the range a mark sits on, if either.
 *
 * Centred, the label on a mark at `min` or `max` hangs half its width past the
 * end of the track, and in a narrow column that is past the edge of whatever
 * holds the slider. So a mark at an end lines its label up inward from the
 * tick instead, and every mark between keeps it centred.
 */
function markEnd(mark: SliderMark, min: number, max: number): 'min' | 'max' | 'between' {
  if (mark.value <= min) {
    return 'min';
  }

  return mark.value >= max ? 'max' : 'between';
}

/**
 * The alignment for each, horizontal then vertical. A vertical slider runs
 * from `min` at the bottom, so its two ends swap; the horizontal pair is
 * logical and turns round under RTL on its own.
 */
const markAlignClasses = {
  min: ['items-start', 'items-end'],
  max: ['items-end', 'items-start'],
  between: ['items-center', 'items-center']
} as const;

/**
 * A value chosen along a range.
 *
 * Pass an array to `value` or `defaultValue` and it becomes a range slider with
 * one thumb per entry — there is no separate `range` prop, because the shape of
 * the value already says which one this is.
 */
export const Slider = React.forwardRef<HTMLDivElement, SliderProps>(function Slider(rawProps, ref) {
  const {
    size = 'md',
    color = 'primary',
    orientation = 'horizontal',
    label,
    description,
    showValue = false,
    marks = false,
    disabled: disabledProp,
    classNames,
    min = 0,
    max = 100,
    step = 1,
    getAriaLabel,
    getAriaValueText,
    className,
    style,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    locale,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'locale']);
  const disabled = useFieldsetDisabled(disabledProp);
  // A locale that is not a plain tag is the caller's own choice and goes through
  // as it is; only a missing one is pinned while the page hydrates.
  const unnamedLocale = useIntlLocale(undefined);
  // `locale` is Intl's, which may be an `Intl.Locale` or a list of them; the
  // message table reads the tag of the first.
  const tag = [locale].flat()[0];
  const messages = useMessages(sliderMessages, tag === undefined ? undefined : String(tag));

  const vertical = orientation === 'vertical';
  const descriptionId = React.useId();
  // What names and describes the slider is on the thumbs, which are the
  // controls. On the root it named a `<div>`.
  const describedBy =
    [ariaDescribedBy, hasContent(description) ? descriptionId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  const markList = React.useMemo(
    () => (marks === true ? stepMarks(min, max, step) : marks === false ? [] : [...marks]),
    [marks, min, max, step]
  );

  const slots = {
    '--n-fill': `var(--neba-${color}-fill)`,
    '--n-accent': `var(--neba-${color}-accent)`,
    '--n-soft': `var(--neba-${color}-soft)`,
    '--n-soft-hover': `var(--neba-${color}-soft-hover)`,
    '--n-line-hover': `var(--neba-${color}-line-hover)`,
    '--n-ring': `var(--neba-${color}-ring)`
  } as React.CSSProperties;

  // One thumb per value. The count comes off whichever of the two was given, so
  // an uncontrolled range slider works without being told it is one.
  const values = props.value ?? props.defaultValue;
  const thumbCount = Array.isArray(values) ? values.length : 1;
  // Base UI reads a range's thumbs as "20 start range" in English whatever the
  // locale, so the words come from the message table instead.
  const valueText =
    getAriaValueText ??
    (thumbCount > 1
      ? (formatted: string, _value: number, index: number) =>
          fillMessage(index === 0 ? messages.rangeStart : messages.rangeEnd, { value: formatted })
      : undefined);

  const control = (
    <BaseUISlider.Control
      className={cx(
        'flex touch-none select-none items-center justify-center',
        vertical
          ? `${trackBoxWidthClasses[size]} h-full flex-col`
          : `w-full ${trackBoxHeightClasses[size]}`,
        classNames?.control
      )}
    >
      <BaseUISlider.Track
        className={cx(
          disabled ? disabledRailClasses : railClasses,
          vertical
            ? `${verticalThicknessClasses[size]} h-full`
            : `${trackThicknessClasses[size]} w-full`,
          classNames?.track
        )}
      >
        <BaseUISlider.Indicator
          className={cx(
            disabled ? disabledIndicatorClasses : indicatorClasses,
            classNames?.indicator
          )}
        />
        {Array.from({ length: thumbCount }, (_, index) => (
          <BaseUISlider.Thumb
            key={index}
            index={index}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={describedBy}
            getAriaLabel={getAriaLabel}
            getAriaValueText={valueText}
            className={(state) =>
              cx(
                disabled
                  ? disabledThumbClasses
                  : thumbClasses +
                      ' ' +
                      (state.dragging && state.activeThumbIndex === index
                        ? heldThumbShadowClasses
                        : thumbShadowClasses),
                thumbSizeClasses[size],
                classNames?.thumb
              )
            }
          />
        ))}
      </BaseUISlider.Track>
    </BaseUISlider.Control>
  );

  const labelled = markList.some((mark) => hasContent(mark.label));

  /*
   * The marks sit beside the control rather than inside the track: a tick drawn
   * on the rail has to stay legible over both the fill and the groove, and the
   * only ways to do that are an opacity or a second colour that neither the
   * palette nor the state rules have a place for.
   *
   * The row is `aria-hidden` on purpose. The thumb already announces its value
   * and its range, and a screen reader reading the same numbers again as loose
   * text before it is noise rather than information.
   */
  const markRow =
    markList.length > 0 ? (
      <div
        aria-hidden="true"
        className={cx(
          'relative',
          metaTextClasses[size],
          vertical ? 'h-full ps-3' : labelled ? 'h-[calc(1lh+0.375rem)] w-full' : 'h-1.5 w-full'
        )}
      >
        {markList.map((mark, index) => (
          <span
            key={`${mark.value}:${index}`}
            className={cx(
              markStackClasses,
              vertical ? 'start-0 h-0 gap-1.5' : 'top-0 w-0 flex-col',
              markAlignClasses[markEnd(mark, min, max)][vertical ? 1 : 0],
              classNames?.mark
            )}
            style={markPosition(mark, min, max, vertical)}
          >
            <span className={cx(tickClasses, vertical ? 'h-px w-1.5' : 'h-1.5 w-px')} />
            {hasContent(mark.label) ? (
              <span className="whitespace-nowrap">{mark.label}</span>
            ) : null}
          </span>
        ))}
        {/* Every mark is out of flow, so a vertical column would have no width
            of its own. The widest label is what it should be, which is the one
            question the sizer answers. */}
        {vertical ? (
          <WidthSizer
            samples={markList.filter((mark) => hasContent(mark.label)).map((mark) => mark.label)}
          />
        ) : null}
      </div>
    ) : null;

  return (
    <BaseUISlider.Root
      ref={ref}
      locale={locale ?? unnamedLocale}
      orientation={orientation}
      disabled={disabled}
      className={cx(
        'flex',
        vertical ? 'w-fit flex-col items-center gap-2' : 'w-full flex-col gap-1.5',
        disabled ? '[&_*]:cursor-not-allowed' : '',
        className ?? ''
      )}
      style={{ ...slots, ...style }}
      min={min}
      max={max}
      step={step}
      {...props}
    >
      {label || showValue ? (
        <div className={`flex w-full items-baseline gap-2 ${metaTextClasses[size]}`}>
          {label ? (
            <BaseUISlider.Label
              className={cx(
                'font-medium',
                disabled ? 'text-(--neba-disabled-fg)' : 'text-(--neba-fg)',
                classNames?.label
              )}
            >
              {label}
            </BaseUISlider.Label>
          ) : null}
          {showValue ? (
            <BaseUISlider.Value className="ms-auto tabular-nums text-(--neba-muted-fg)">
              {typeof showValue === 'function' ? showValue : null}
            </BaseUISlider.Value>
          ) : null}
        </div>
      ) : null}

      {vertical ? (
        // Grows into a height the root was given and is 10rem without one. It
        // was fixed at 10rem, so a height on the root left the track as it was.
        <div className="flex min-h-0 flex-[1_1_10rem] items-stretch">
          {control}
          {markRow}
        </div>
      ) : (
        control
      )}
      {vertical ? null : markRow}

      {description ? (
        <div
          id={descriptionId}
          className={cx(metaTextClasses[size], 'text-(--neba-muted-fg)', classNames?.description)}
        >
          {description}
        </div>
      ) : null}
    </BaseUISlider.Root>
  );
});
