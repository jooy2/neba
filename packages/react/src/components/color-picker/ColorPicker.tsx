'use client';

import * as React from 'react';
import { Field } from '@base-ui/react/field';
import { PickerShell } from '../../internal/picker.js';
import { CheckIcon } from '../../internal/icons.js';
import { colorMessages, fillMessage, useMessages } from '../../internal/i18n.js';
import { numberFormatter } from '../../internal/format.js';
import {
  checkerBackground,
  clamp,
  cssColor,
  defaultSwatches,
  formatColor,
  parseColor,
  readableInk
} from '../../internal/color.js';
import {
  controlTextClasses,
  cx,
  focusRingClasses,
  metaTextClasses,
  radiusClasses,
  stackGapClasses,
  surfaceSlots,
  transitionClasses
} from '../../internal/styles.js';
import type { ColorFormat, Hsv } from '../../internal/color.js';
import type {
  NebaColor,
  NebaElevation,
  NebaLabelPlacement,
  NebaSize,
  NebaStyleProps
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale } from '../../internal/media.js';
import { useFieldsetDisabled } from '../../internal/fieldset.js';

/** The names for the parts of the picker that have no text on them. */
export interface ColorPickerLabels {
  /** The saturation/brightness square. */
  area: string;
  /** What its position is read as, with `{saturation}` and `{brightness}` in it. */
  areaValue: string;
  /** The hue rail beside it. */
  hue: string;
  /** The opacity rail, when `alpha` is on. */
  alpha: string;
  /** The field the value can be typed into. */
  value: string;
  /** The grid of ready-made colours. */
  swatches: string;
  /** The × that empties the control. */
  clear: string;
  /** What the trigger reads before anything has been chosen. */
  empty: string;
}

export interface ColorPickerProps
  extends
    NebaStyleProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, 'color' | 'defaultValue' | 'onChange'> {
  /** The colour, as a CSS string. Pass it to drive the picker yourself. */
  value?: string;
  /** Where an uncontrolled picker starts. @default '#1a58d1' */
  defaultValue?: string;
  /** Called with the new colour, written in `format`. */
  onValueChange?: (value: string) => void;
  /**
   * Which notation the value is written in on the way out.
   * @default 'hex'
   */
  format?: ColorFormat;
  /**
   * Offers an opacity rail, and lets the value carry a fourth channel.
   * @default false
   */
  alpha?: boolean;
  /**
   * The ready-made colours under the panel. `false` draws none; an array of CSS
   * colour strings replaces the built-in set.
   */
  swatches?: readonly string[] | false;
  /**
   * Draws the panel in the page instead of in a popup, with no trigger.
   * @default false
   */
  inline?: boolean;
  /**
   * The field under the panel that the value can be typed into.
   * @default true
   */
  editable?: boolean;
  /** The control's name. */
  label?: React.ReactNode;
  /**
   * Where the label is drawn: above the trigger, or in a notch cut into its
   * top edge. The swatch at the trigger's start is where a `float` label would
   * rest, so `float` keeps it in the notch as well. Ignored with `inline`,
   * which has no trigger to put a notch in.
   * @default 'top'
   */
  labelPlacement?: NebaLabelPlacement;
  /** Helper text below it. */
  description?: React.ReactNode;
  /** Error message below. Its presence also turns the control invalid. */
  error?: React.ReactNode;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Shows the colour and forbids changing it. @default false */
  readOnly?: boolean;
  /** Stretches the trigger to its container. @default false */
  fullWidth?: boolean;
  /** Offers the × that empties the control. @default false */
  clearable?: boolean;
  /** Submits with a form under this name. */
  name?: string;
  /** Whether the popup is open. Pass it to drive the popup yourself. */
  open?: boolean;
  /** Where an uncontrolled popup starts. @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Which language the accessible names are written in — a BCP 47 tag such as
   * `ko`, `pt-BR` or `zh-Hant`. Unsupported tags fall back to English.
   */
  locale?: string;
  /** Overrides for those names, one at a time. */
  labels?: Partial<ColorPickerLabels>;
  /** Drop shadow depth on the trigger. `0` (the default) is flat. @default 0 */
  elevation?: NebaElevation;
}

/* ---------------------------------------------------------------------------
 * Scale
 * ------------------------------------------------------------------------- */

/**
 * How wide the panel is, and it is a ladder of its own rather than a step off
 * the control heights: a saturation square is a *space* to aim at, not a row to
 * read, and one 32px tall would give the pointer four hundred distinguishable
 * colours out of a possible ten thousand.
 */
const panelWidthClasses: Record<NebaSize, string> = {
  xs: 'w-40',
  sm: 'w-44',
  md: 'w-52',
  lg: 'w-60',
  xl: 'w-72'
};

const areaHeightClasses: Record<NebaSize, string> = {
  xs: 'h-24',
  sm: 'h-28',
  md: 'h-32',
  lg: 'h-40',
  xl: 'h-48'
};

const railHeightClasses: Record<NebaSize, string> = {
  xs: 'h-2.5',
  sm: 'h-3',
  md: 'h-3.5',
  lg: 'h-4',
  xl: 'h-5'
};

/** The panel's own gaps, one track tighter than a form's. */
const panelGapClasses: Record<NebaSize, string> = {
  xs: 'gap-1.5',
  sm: 'gap-2',
  md: 'gap-2.5',
  lg: 'gap-3',
  xl: 'gap-3.5'
};

/**
 * The thumb, in pixels rather than on the spacing scale.
 *
 * It is centred on its value with a negative margin instead of a `translate`,
 * which needs the number rather than a class — and a negative margin is also
 * the one centring that survives a caller's own transform on the panel.
 */
const thumbSizes: Record<NebaSize, number> = { xs: 10, sm: 12, md: 14, lg: 16, xl: 18 };

/* ---------------------------------------------------------------------------
 * Surfaces
 * ------------------------------------------------------------------------- */

/**
 * The spectrum, drawn rather than sampled.
 *
 * Seven stops at the six primaries plus a repeat of red, which is what makes
 * the rail seamless — the wheel is a circle and a gradient is a line, so the
 * only way for 359° to sit next to 0° is to write red down twice.
 */
const hueRailBackground =
  'linear-gradient(to right, #ff0000 0%, #ffff00 16.66%, #00ff00 33.33%, #00ffff 50%, #0000ff 66.66%, #ff00ff 83.33%, #ff0000 100%)';

/** A hairline and a light edge, on something whose fill is the caller's. */
const wellClasses =
  'relative overflow-hidden border ' +
  '[border-color:var(--neba-border)] ' +
  '[box-shadow:var(--neba-plate-glass)]';

const thumbClasses =
  'pointer-events-none absolute rounded-full border-2 border-white ' +
  // Two shadows: a dark hairline so the white ring survives on white, and a
  // soft drop so it survives on black. Neither is tinted with the colour under
  // it, which would make the thumb disappear at exactly the moment it matters.
  '[box-shadow:0_0_0_1px_rgba(0,0,0,0.35),0_1px_3px_rgba(0,0,0,0.4)]';

/* ---------------------------------------------------------------------------
 * Panel
 * ------------------------------------------------------------------------- */

interface PanelProps {
  hsv: Hsv;
  alphaValue: number;
  /**
   * One callback for both channels rather than two.
   *
   * A swatch changes the colour *and* the opacity, and two callbacks would mean
   * two updates in one event — the second built from the state the first has
   * only just replaced. That is not a race that shows up under a pointer drag,
   * where only one channel moves; it shows up the first time somebody picks a
   * translucent swatch and gets the old colour at the new opacity.
   */
  onChange: (next: { hsv: Hsv; alpha: number }) => void;
  text: string;
  onTextChange: (text: string) => void;
  withAlpha: boolean;
  swatches: readonly string[] | false;
  editable: boolean;
  size: NebaSize;
  inert: boolean;
  /** Disabled rather than only read-only, which also takes the text field out of the tab order. */
  disabled: boolean;
  labels: ColorPickerLabels;
  /** What the three sliders' values are formatted in. */
  locale: string | undefined;
}

/** Where a pointer landed inside an element, as a 0–1 fraction of each axis. */
function fractionsOf(event: React.PointerEvent<HTMLElement>): { x: number; y: number } {
  const rect = event.currentTarget.getBoundingClientRect();

  return {
    x: rect.width === 0 ? 0 : clamp((event.clientX - rect.left) / rect.width, 0, 1),
    y: rect.height === 0 ? 0 : clamp((event.clientY - rect.top) / rect.height, 0, 1)
  };
}

/**
 * The square's keys: the arrows in the two step sizes every slider in the
 * library uses, `Page Up` and `Page Down` for a big step in brightness, and
 * `Home` and `End` for the two ends of saturation.
 *
 * Returns `null` for a key it does not answer to, so the caller can leave the
 * event alone — a picker that swallowed Tab would trap the focus in a gradient.
 */
function areaKey(
  event: React.KeyboardEvent,
  s: number,
  v: number
): { s: number; v: number } | null {
  const step = event.shiftKey ? 10 : 1;

  switch (event.key) {
    case 'ArrowLeft':
      return { s: s - step, v };
    case 'ArrowRight':
      return { s: s + step, v };
    case 'ArrowUp':
      return { s, v: v + step };
    case 'ArrowDown':
      return { s, v: v - step };
    case 'PageUp':
      return { s, v: v + 10 };
    case 'PageDown':
      return { s, v: v - 10 };
    case 'Home':
      return { s: 0, v };
    case 'End':
      return { s: 100, v };
    default:
      return null;
  }
}

/**
 * A rail's keys, which are a slider's: either arrow pair a step at a time (ten
 * with Shift), `Page Up` and `Page Down` ten steps, `Home` and `End` the ends.
 * `unit` is how far one step goes, and a hue wraps round rather than stopping.
 */
function railKey(
  event: React.KeyboardEvent,
  now: number,
  max: number,
  unit: number,
  wrap: boolean
): number | null {
  const step = (event.shiftKey ? 10 : 1) * unit;
  let next: number;

  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      next = now + step;
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
      next = now - step;
      break;
    case 'PageUp':
      next = now + 10 * unit;
      break;
    case 'PageDown':
      next = now - 10 * unit;
      break;
    case 'Home':
      return 0;
    case 'End':
      return max;
    default:
      return null;
  }

  return wrap ? ((next % max) + max) % max : clamp(next, 0, max);
}

function ColorPanel({
  hsv,
  alphaValue,
  onChange,
  text,
  onTextChange,
  withAlpha,
  swatches,
  editable,
  size,
  inert,
  disabled,
  labels,
  locale
}: PanelProps) {
  const intlLocale = useIntlLocale(locale);
  const thumb = thumbSizes[size];
  /* What a screen reader hears for each slider. The platform writes a
     percentage and an angle in the reader's language already, so only the
     square, which has to say which of its two numbers is which, needs words. */
  const percent = numberFormatter(intlLocale, { style: 'percent', maximumFractionDigits: 0 });
  const degrees = numberFormatter(intlLocale, {
    style: 'unit',
    unit: 'degree',
    unitDisplay: 'long',
    maximumFractionDigits: 0
  });
  const offset = -thumb / 2;
  const pure = cssColor({ h: hsv.h, s: 100, v: 100 });
  const solid = cssColor(hsv);

  /* Each swatch parsed, and written as hex for the comparison that marks the
     chosen one, once per list. The panel renders on every pointer move of a
     drag, and doing it inline parsed and formatted all sixteen swatches, and
     formatted the current colour sixteen times, on each of them. */
  const swatchList = React.useMemo(
    () =>
      swatches
        ? swatches.map((swatch) => {
            const parsed = parseColor(swatch);

            return {
              swatch,
              parsed,
              hex: parsed ? formatColor(parsed.hsv, parsed.alpha, 'hex') : null
            };
          })
        : [],
    [swatches]
  );
  const currentHex = swatchList.length > 0 ? formatColor(hsv, alphaValue, 'hex') : null;

  /** Pointer capture on the element itself, so a drag off the panel keeps working. */
  const track = (handler: (event: React.PointerEvent<HTMLElement>) => void) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (inert) {
        return;
      }

      event.currentTarget.setPointerCapture(event.pointerId);
      handler(event);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (inert || !event.currentTarget.hasPointerCapture(event.pointerId)) {
        return;
      }

      handler(event);
    }
  });

  const railProps = (
    label: string,
    text: string,
    now: number,
    max: number,
    unit: number,
    wrap: boolean,
    commit: (next: number) => void
  ) => ({
    role: 'slider' as const,
    tabIndex: inert ? -1 : 0,
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': max,
    'aria-valuenow': Math.round(now),
    'aria-valuetext': text,
    'aria-orientation': 'horizontal' as const,
    'aria-disabled': inert || undefined,
    onKeyDown: (event: React.KeyboardEvent) => {
      const next = railKey(event, now, max, unit, wrap);

      if (inert || next === null) {
        return;
      }

      event.preventDefault();
      commit(next);
    }
  });

  return (
    <div className={cx('flex flex-col', panelWidthClasses[size], panelGapClasses[size])}>
      <div
        {...track((event) => {
          const { x, y } = fractionsOf(event);

          onChange({ hsv: { h: hsv.h, s: x * 100, v: (1 - y) * 100 }, alpha: alphaValue });
        })}
        role="slider"
        tabIndex={inert ? -1 : 0}
        aria-label={labels.area}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s)}
        aria-valuetext={fillMessage(labels.areaValue, {
          saturation: percent.format(hsv.s / 100),
          brightness: percent.format(hsv.v / 100)
        })}
        aria-disabled={inert || undefined}
        onKeyDown={(event) => {
          const next = areaKey(event, hsv.s, hsv.v);

          if (inert || !next) {
            return;
          }

          event.preventDefault();
          onChange({
            hsv: { h: hsv.h, s: clamp(next.s, 0, 100), v: clamp(next.v, 0, 100) },
            alpha: alphaValue
          });
        }}
        className={cx(
          wellClasses,
          areaHeightClasses[size],
          radiusClasses[size],
          focusRingClasses,
          inert ? 'cursor-default' : 'cursor-crosshair touch-none'
        )}
        style={{
          backgroundColor: pure,
          // Black over white: the first image in the list is the one on top, and
          // the brightness ramp has to be above the saturation ramp or the
          // bottom of the square never reaches black.
          backgroundImage:
            'linear-gradient(to top, #000000, rgba(0, 0, 0, 0)), linear-gradient(to right, #ffffff, rgba(255, 255, 255, 0))'
        }}
      >
        <span
          className={thumbClasses}
          style={{
            width: thumb,
            height: thumb,
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            marginLeft: offset,
            marginTop: offset,
            backgroundColor: solid
          }}
        />
      </div>

      <div
        {...track((event) =>
          onChange({ hsv: { ...hsv, h: fractionsOf(event).x * 360 }, alpha: alphaValue })
        )}
        {...railProps(labels.hue, degrees.format(hsv.h), hsv.h, 360, 2, true, (h) =>
          onChange({ hsv: { ...hsv, h }, alpha: alphaValue })
        )}
        className={cx(
          wellClasses,
          railHeightClasses[size],
          'rounded-full',
          focusRingClasses,
          inert ? 'cursor-default' : 'cursor-pointer touch-none'
        )}
        style={{ backgroundImage: hueRailBackground }}
      >
        <span
          className={thumbClasses}
          style={{
            width: thumb,
            height: thumb,
            left: `${(hsv.h / 360) * 100}%`,
            top: '50%',
            marginLeft: offset,
            marginTop: offset,
            backgroundColor: pure
          }}
        />
      </div>

      {withAlpha ? (
        <div
          {...track((event) => onChange({ hsv, alpha: fractionsOf(event).x }))}
          {...railProps(
            labels.alpha,
            percent.format(alphaValue),
            alphaValue * 100,
            100,
            1,
            false,
            (share) => onChange({ hsv, alpha: share / 100 })
          )}
          className={cx(
            wellClasses,
            railHeightClasses[size],
            'rounded-full',
            focusRingClasses,
            inert ? 'cursor-default' : 'cursor-pointer touch-none'
          )}
          style={checkerBackground}
        >
          {/* The ramp is a layer over the chequer rather than another background
              on the same element, because a gradient and a chequer cannot share
              one `background-image` without one of them tiling the other. */}
          <span
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(to right, ${cssColor(hsv, 0)}, ${solid})`
            }}
          />
          <span
            className={thumbClasses}
            style={{
              width: thumb,
              height: thumb,
              left: `${alphaValue * 100}%`,
              top: '50%',
              marginLeft: offset,
              marginTop: offset,
              backgroundColor: cssColor(hsv, alphaValue)
            }}
          />
        </div>
      ) : null}

      {editable ? (
        <div className={cx('flex items-center', panelGapClasses[size])}>
          <span
            aria-hidden="true"
            className={cx('shrink-0 rounded-full border', '[border-color:var(--neba-border)]')}
            style={{ width: thumb + 6, height: thumb + 6, ...checkerBackground }}
          >
            <span
              className="block size-full rounded-full"
              style={{ backgroundColor: cssColor(hsv, alphaValue) }}
            />
          </span>
          <input
            type="text"
            value={text}
            readOnly={inert}
            disabled={disabled}
            spellCheck={false}
            autoComplete="off"
            aria-label={labels.value}
            onChange={(event) => onTextChange(event.target.value)}
            className={cx(
              'neba-input min-w-0 flex-1 border bg-transparent px-1.5 py-1 font-mono lowercase',
              '[border-color:var(--neba-border)]',
              radiusClasses.xs,
              metaTextClasses[size],
              'text-(--neba-fg)',
              // No `[outline:none]` beside the ring: the house transition
              // declares it at rest for the colour to travel from, and two
              // `outline` shorthands of equal specificity are decided by the
              // order Tailwind generated them in rather than by intent.
              transitionClasses,
              'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-1'
            )}
          />
        </div>
      ) : null}

      {swatchList.length > 0 ? (
        <div role="group" aria-label={labels.swatches} className="grid grid-cols-8 gap-1">
          {swatchList.map(({ swatch, parsed, hex }) => {
            const chosen = parsed !== null && hex === currentHex;

            return (
              <button
                key={swatch}
                type="button"
                disabled={inert}
                aria-label={swatch}
                aria-pressed={chosen}
                onClick={() => {
                  if (!parsed) {
                    return;
                  }

                  onChange(parsed);
                }}
                className={cx(
                  'flex aspect-square items-center justify-center rounded-full border',
                  '[border-color:color-mix(in_oklab,var(--neba-fg)_18%,transparent)]',
                  '[transition:box-shadow_var(--neba-duration)_var(--neba-ease)]',
                  focusRingClasses,
                  inert
                    ? 'cursor-default'
                    : 'cursor-pointer hover:[box-shadow:var(--neba-shadow-1)]',
                  '[&_svg]:size-3'
                )}
                style={{ backgroundColor: swatch }}
              >
                {/* Black or white, decided by what can actually be read on the
                    swatch — a fixed white tick vanishes on yellow. */}
                {chosen && parsed ? (
                  <span style={{ color: readableInk(parsed.hsv) }}>
                    <CheckIcon />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * The component
 * ------------------------------------------------------------------------- */

/** The widest string each notation can produce, so the trigger stops resizing. */
function widthSamples(format: ColorFormat, withAlpha: boolean): string[] {
  if (format === 'hex') {
    return [withAlpha ? '#ffffffff' : '#ffffff'];
  }

  if (format === 'rgb') {
    return [withAlpha ? 'rgba(255, 255, 255, 0.55)' : 'rgb(255, 255, 255)'];
  }

  return [withAlpha ? 'hsla(360, 100%, 100%, 0.55)' : 'hsl(360, 100%, 100%)'];
}

const fallbackHsv: Hsv = { h: 217, s: 87, v: 82 };

/**
 * A colour, chosen by eye.
 *
 * A saturation square with a hue rail beside it — the arrangement every design
 * tool has settled on, because it is the one that puts every colour of a hue
 * within a single movement of the pointer. `alpha` adds a third rail, `format`
 * decides which notation comes back out, and `swatches` puts the handful of
 * colours a product actually uses one click away.
 *
 * The panel's state is HSV and it never leaves that model, which is what keeps
 * the hue rail still while the pointer is in the black corner: through RGB,
 * every shade of black is the same colour and the rail would snap to red.
 *
 * There is no colour library under this. The conversions are in
 * `internal/color.ts`, which is under four hundred lines of arithmetic — the whole
 * reason no colour library comes with it.
 */
export const ColorPicker = React.forwardRef<HTMLDivElement, ColorPickerProps>(
  function ColorPicker(rawProps, ref) {
    const {
      value,
      defaultValue = '#1a58d1',
      onValueChange,
      format = 'hex',
      alpha = false,
      swatches = defaultSwatches,
      inline = false,
      editable = true,
      label,
      labelPlacement,
      description,
      error,
      invalid,
      required = false,
      disabled: disabledProp,
      readOnly = false,
      fullWidth = false,
      clearable = false,
      name,
      open,
      defaultOpen = false,
      onOpenChange,
      locale,
      labels: labelOverrides,
      variant = 'outline',
      size = 'md',
      color = 'primary',
      density = 'default',
      elevation = 0,
      className,
      style,
      ...props
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale', 'labelPlacement']);

    // A disabled Fieldset around the picker disables it too. The popup's shell
    // reads it for itself; the panel, which an inline picker draws on its own,
    // has only this to go on.
    const disabled = useFieldsetDisabled(disabledProp);
    const messages = useMessages(colorMessages, locale);
    const labels: ColorPickerLabels = React.useMemo(
      () => ({ ...messages, ...labelOverrides }),
      [messages, labelOverrides]
    );

    const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
    const current = value ?? uncontrolledValue;

    const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
    const isOpen = open ?? uncontrolledOpen;

    /**
     * HSV is the state, and the value is what it is written down as.
     *
     * The other way round — parsing the string on every render — is what makes a
     * picker's hue rail jump: `#000000` has no hue to read back, so dragging into
     * the bottom of the square would reset the rail to red. So the model is kept
     * and the string is derived from it, and an incoming `value` only re-seeds the
     * model when it says something different from what the model already means.
     */
    const [model, setModel] = React.useState(
      () => parseColor(current) ?? { hsv: fallbackHsv, alpha: 1 }
    );
    const [text, setText] = React.useState(() => (current ? current : ''));

    const written = formatColor(model.hsv, alpha ? model.alpha : 1, format);
    const empty = current === '';

    React.useEffect(() => {
      const parsed = parseColor(current);

      if (!parsed) {
        // Not a colour this understands — `''` after a clear, or something a
        // caller made up. The field shows it and the panel stays where it was.
        // The model is the source of truth and the string is derived from it;
        // re-seeding on a render instead is what makes the hue rail snap to red
        // at `#000000`.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setText(current);

        return;
      }

      // Compared as colours rather than as strings. `#FF0000` and `#ff0000` are
      // the same colour written two ways, and a string comparison would re-seed
      // the model from a value it had just produced, on every render, forever.
      if (formatColor(parsed.hsv, alpha ? parsed.alpha : 1, format) === written) {
        return;
      }

      setText(current);
      setModel(parsed);
    }, [current, written, alpha, format]);

    const commit = (next: { hsv: Hsv; alpha: number }, typed?: string) => {
      setModel(next);

      const output = formatColor(next.hsv, alpha ? next.alpha : 1, format);

      setText(typed ?? output);

      if (value === undefined) {
        setUncontrolledValue(output);
      }

      onValueChange?.(output);
    };

    const inert = disabled || readOnly;
    const labelId = React.useId();
    const descriptionId = React.useId();
    const errorId = React.useId();

    const panel = (
      <ColorPanel
        hsv={model.hsv}
        alphaValue={model.alpha}
        onChange={commit}
        text={text}
        onTextChange={(next) => {
          setText(next);

          const parsed = parseColor(next);

          if (parsed) {
            commit(parsed, next);
          }
        }}
        withAlpha={alpha}
        swatches={swatches}
        editable={editable}
        size={size}
        inert={inert}
        disabled={Boolean(disabled)}
        labels={labels}
        locale={locale}
      />
    );

    /*
     * The field a `Form` knows about, for an inline picker. The popup's shell
     * draws its own; an inline picker draws no shell, so it draws this here.
     * It is a real input a Base UI Form registers, as the shell's is: it
     * carries the value under `name`, so it reaches `onSubmit` and a native
     * submit alike, it is `required` when the picker is and holds the submit
     * back while it is empty, and it is how `errors[name]` finds the picker.
     * Disabled with the picker, which keeps it out of the form, and left out
     * of validation when read-only, because nobody can fill that in. A submit
     * that finds it invalid focuses it, and it hands the focus on to the
     * square, which is the first thing that sets a colour.
     */
    const formControl =
      name || (required && !inert) ? (
        <Field.Control
          aria-hidden="true"
          tabIndex={-1}
          name={name}
          value={empty ? '' : name ? written : 'chosen'}
          required={required && !inert}
          readOnly={readOnly}
          onFocus={(event) =>
            event.currentTarget.parentElement
              ?.querySelector<HTMLElement>('[role="slider"]')
              ?.focus()
          }
          className="pointer-events-none absolute start-0 bottom-0 size-px overflow-hidden opacity-0 [clip-path:inset(50%)]"
        />
      ) : null;

    if (inline) {
      const family: NebaColor = (invalid ?? Boolean(error)) ? 'danger' : color;
      const described = [description ? descriptionId : '', error ? errorId : '']
        .filter(Boolean)
        .join(' ');

      return (
        // A group named by the label and described by the note under it, so the
        // square, the rails and the field inside are heard as one picker rather
        // than as a hue slider with no context — twice, for two pickers.
        <Field.Root
          ref={ref}
          role="group"
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={described || undefined}
          disabled={disabled}
          invalid={invalid ?? Boolean(error)}
          className={cx('relative flex flex-col', stackGapClasses[size], className)}
          style={{ ...surfaceSlots(family, elevation), ...style }}
          {...props}
        >
          {label ? (
            <span
              id={labelId}
              className={cx(
                metaTextClasses[size],
                'font-medium',
                disabled ? 'text-(--neba-disabled-fg)' : 'text-(--neba-fg)'
              )}
            >
              {label}
            </span>
          ) : null}

          {panel}

          {description ? (
            <span
              id={descriptionId}
              className={cx(metaTextClasses[size], 'text-(--neba-muted-fg)')}
            >
              {description}
            </span>
          ) : null}

          {error ? (
            <span id={errorId} className={cx(metaTextClasses[size], 'text-(--n-accent)')}>
              {error}
            </span>
          ) : (
            // What the field's own validation says, and an error a `Form` was
            // handed under the picker's `name`. Drawn only while it is invalid.
            <Field.Error className={cx(metaTextClasses[size], 'text-(--n-accent)')} />
          )}

          {formControl}
        </Field.Root>
      );
    }

    // A name written on the picker is its trigger's, as the shell takes it.
    const { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest } = props;

    return (
      <div ref={ref} className={fullWidth ? 'w-full' : 'inline-block'} {...rest}>
        <PickerShell
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          variant={variant}
          size={size}
          color={color}
          density={density}
          elevation={elevation}
          style={style}
          label={label}
          labelPlacement={labelPlacement}
          description={description}
          error={error}
          invalid={invalid}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          fullWidth={fullWidth}
          className={className}
          startIcon={
            <span
              aria-hidden="true"
              className={cx(
                'block size-[1.15em] shrink-0 rounded-full border',
                '[border-color:color-mix(in_oklab,var(--neba-fg)_18%,transparent)]'
              )}
              style={checkerBackground}
            >
              <span
                className="block size-full rounded-full"
                style={{
                  backgroundColor: empty
                    ? 'transparent'
                    : cssColor(model.hsv, alpha ? model.alpha : 1)
                }}
              />
            </span>
          }
          display={empty ? labels.empty : written}
          samples={widthSamples(format, alpha)}
          empty={empty}
          clearable={clearable}
          onClear={() => {
            if (value === undefined) {
              setUncontrolledValue('');
            }

            setText('');
            onValueChange?.('');
          }}
          open={isOpen}
          onOpenChange={(next) => {
            if (open === undefined) {
              setUncontrolledOpen(next);
            }

            onOpenChange?.(next);
          }}
          clearLabel={labels.clear}
          initialFocus
          hiddenValues={name ? [{ name, value: empty ? '' : written }] : undefined}
        >
          <div className={controlTextClasses[size]}>{panel}</div>
        </PickerShell>
      </div>
    );
  }
);
