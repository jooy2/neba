import * as React from 'react';
import { Field } from '@base-ui/react/field';
import { Popover } from '@base-ui/react/popover';
import { CloseIcon } from './icons.js';
import { WidthSizer } from './sizer.js';
import {
  chipRemoveClasses,
  controlTextLeadingClasses,
  cx,
  disabledClasses,
  fieldFocusTransitionClasses,
  fieldHeightClasses,
  fieldReadOnlyClasses,
  fieldRestClasses,
  fieldRingClasses,
  fieldSheetClasses,
  fieldSheetDisabledClasses,
  fieldSheetReadOnlyClasses,
  gapClasses,
  hasContent,
  iconClasses,
  metaTextClasses,
  paddingXClasses,
  popupFadeClasses,
  radiusClasses,
  readOnlyFilterClasses,
  stackGapClasses,
  surfaceClasses,
  surfaceSlots,
  transitionClasses
} from './styles.js';
import type {
  NebaBreakpoint,
  NebaColor,
  NebaElevation,
  NebaLabelPlacement,
  NebaSize,
  NebaStyleProps
} from '../types.js';
import { fieldSpotlightSlot, glowClasses, trackPointer } from './glow.js';
import { useFieldsetDisabled } from './fieldset.js';
import { FieldNotch, NotchFrame } from './notch.js';

/**
 * The shell all four pickers wear: a field-shaped trigger with a popup hanging
 * off it.
 *
 * It is here rather than in one of the components for the reason the calendar
 * is: four components need it, and none of them should have to import another.
 * What it draws is deliberately not new — the trigger is `fieldRestClasses`,
 * which is the same box a TextField and a Select's trigger are drawn on, to the
 * pixel. A form where the date field is a different height, radius or colour
 * from the text field beside it is a form that looks assembled rather than
 * designed.
 *
 * The one thing the pickers do *not* offer is typing a date into the trigger.
 * Parsing a date out of free text is locale-dependent in a way that cannot be
 * done honestly without a date library, and a field that understands `27/7/26`
 * in one browser and not the next is worse than one that never claimed to. So
 * the trigger is a button, exactly as a Select's is, and the calendar is where
 * the answer comes from.
 */

/* ---------------------------------------------------------------------------
 * Colour
 * ------------------------------------------------------------------------- */

/**
 * The popup's slots: a container's undyed sheet with the *control* fill added
 * back on top.
 *
 * Neither generator in `internal/styles` says this on its own, and the reason is
 * that a picker's popup is both things at once. It is a container — it holds a
 * grid of forty-two days, and dyeing the sheet under them would put every one of
 * them on a background it was not chosen against — and it also holds the one
 * filled token in the library that has to be legible without being read, which
 * is the day you picked. So the sheet stays white and the family arrives in the
 * four fill slots the chosen cell reads.
 */
export function popupSlots(color: NebaColor, elevation: NebaElevation): React.CSSProperties {
  return {
    ...surfaceSlots(color, elevation),
    '--n-fill': `var(--neba-${color}-fill)`,
    '--n-fill-hover': `var(--neba-${color}-fill-hover)`,
    '--n-fill-active': `var(--neba-${color}-fill-active)`,
    '--n-on-solid': `var(--neba-${color}-on-solid)`
  } as React.CSSProperties;
}

/* ---------------------------------------------------------------------------
 * Surfaces
 * ------------------------------------------------------------------------- */

/** The trigger's box. A TextField's shell, unchanged. */
const triggerShellClasses =
  'group relative flex w-full items-center select-none ' +
  '[-webkit-tap-highlight-color:transparent] [touch-action:manipulation] ' +
  `${transitionClasses} ${fieldFocusTransitionClasses} ${iconClasses}`;

/**
 * The popup. Like every floating surface in the library it carries a shadow by
 * default, at level 3 — as far as the scale goes without hovering — because it
 * is genuinely off the page rather than merely on top of it.
 */
export const pickerPopupClasses =
  `${surfaceClasses} border bg-(--n-panel-press) [border-color:var(--n-line)] ` +
  '[box-shadow:var(--neba-shadow-3),var(--neba-plate-glass)] [outline:none] ' +
  popupFadeClasses;

/** The popup's own padding, one track tighter than a control's. */
export const popupPaddingClasses: Record<NebaSize, string> = {
  xs: 'p-1.5',
  sm: 'p-2',
  md: 'p-2.5',
  lg: 'p-3',
  xl: 'p-3.5'
};

/* ---------------------------------------------------------------------------
 * The shell
 * ------------------------------------------------------------------------- */

export interface PickerShellProps
  extends
    NebaStyleProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, 'color' | 'children' | 'defaultValue'> {
  elevation?: NebaElevation;
  /** The control's name. */
  label?: React.ReactNode;
  /**
   * Where the label is drawn: above the trigger, in a notch cut into its top
   * edge, or inside it while nothing is chosen, the trigger does not hold the
   * focus and the popup is closed. The
   * glyph a picker draws at its start keeps a `float` label in the notch; pass
   * `startIcon={false}` to give it somewhere to rest.
   * @default 'top'
   */
  labelPlacement?: NebaLabelPlacement;
  /** Helper text below it. */
  description?: React.ReactNode;
  /** Error message below. Its presence also turns the control invalid. */
  error?: React.ReactNode;
  invalid?: boolean;
  /** The glyph before the value — a calendar or a clock. */
  startIcon?: React.ReactNode;
  fullWidth?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  id?: string;
}

interface InternalShellProps extends PickerShellProps {
  /** What the trigger reads. A placeholder when `empty`. */
  display: React.ReactNode;
  /**
   * Everything the display could hold, so the trigger stops changing width
   * with its value. `displaySamples` in `internal/date` produces them for a
   * date, a TreeSelect hands over its labels, and `WidthSizer` is what lays
   * them out.
   */
  samples?: readonly React.ReactNode[];
  /**
   * The id the label is drawn with, for a popup whose contents are named by
   * the field's label. One is made up when it is not given.
   */
  labelId?: string;
  /** Nothing has been chosen yet, so the display is muted. */
  empty: boolean;
  /** Offers the × that empties the control. */
  clearable?: boolean;
  onClear: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * The × that empties the control, named. One string rather than the whole
   * `labels` set, which is all the shell ever drew of it — asking for
   * twenty to render one is what had a ColorPicker spreading the picker
   * defaults it does not use over a label it does.
   */
  clearLabel: string;
  /**
   * What the control submits, one row per value. The first row is the field a
   * `Form` registers — see the note at the end of the shell — and the rest are
   * `<input type="hidden">`, so `FormData.getAll(name)` has every one.
   */
  hiddenValues?: Array<{ name: string; value: string }>;
  /**
   * The name carries a list — a range's two ends, a multiple TreeSelect's
   * choices — so a `Form` hands `onSubmit` every value under it, as an array,
   * rather than the one a registered field holds.
   */
  repeats?: boolean;
  /** How far off the trigger the popup sits. */
  sideOffset?: number;
  /**
   * A class name for the popup itself, which no `className` can reach: it is
   * portalled to the end of `<body>`, outside the element the root class lands
   * on. Only TreeSelect offers it to a caller so far.
   */
  popupClassName?: string;
  /**
   * Whether opening moves the focus to the first thing in the popup that takes
   * it. Off for the date pickers, whose calendar focuses its own day; on for a
   * popup that does nothing of the kind, or the focus would stay on the trigger
   * and a reader who opened it from the keyboard would be typing at nothing.
   */
  initialFocus?: boolean;
  children: React.ReactNode;
  triggerRef?: React.Ref<HTMLButtonElement>;
}

/**
 * A trigger, a label, the two lines of text under it, and a popup.
 *
 * Everything about it that is visible is a decision already made elsewhere: the
 * shell classes, the read-only and disabled treatments, the label's type scale
 * and the way `invalid` re-points the whole colour family at `danger` so the
 * edge, the ring and the message turn over together.
 */
export function PickerShell({
  variant = 'outline',
  size = 'md',
  color = 'primary',
  density = 'default',
  elevation = 0,
  label,
  labelPlacement = 'top',
  description,
  error,
  invalid,
  startIcon,
  fullWidth = false,
  disabled: disabledProp,
  readOnly = false,
  required = false,
  id,
  className,
  style,
  display,
  samples,
  labelId: labelIdProp,
  empty,
  clearable = false,
  onClear,
  open,
  onOpenChange,
  clearLabel,
  hiddenValues,
  repeats = false,
  sideOffset = 6,
  popupClassName,
  initialFocus = false,
  children,
  triggerRef,
  // The trigger's, not the root's: on the root they named a `<div>` nobody
  // reads, and a picker with no visible label had a trigger with no name.
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: InternalShellProps) {
  const disabled = useFieldsetDisabled(disabledProp);
  const generatedId = React.useId();
  const triggerId = id ?? `${generatedId}-trigger`;
  const labelId = labelIdProp ?? `${generatedId}-label`;
  const descriptionId = `${generatedId}-description`;
  const errorId = `${generatedId}-error`;

  const hasError = error !== undefined && error !== null && error !== false && error !== '';
  const isInvalid = invalid ?? hasError;
  const family: NebaColor = isInvalid ? 'danger' : color;
  const inert = disabled || readOnly;

  const describedBy =
    cx(description ? descriptionId : null, hasError ? errorId : null) || undefined;

  const [first, ...rest] = hiddenValues ?? [];

  const notched = labelPlacement !== 'top' && hasContent(label);
  const rests = notched && labelPlacement === 'float' && !hasContent(startIcon);

  const shell = (
    <span
      // The spotlight, and only the spotlight — see `internal/glow.ts`.
      onPointerMove={trackPointer(undefined, !inert)}
      className={cx(
        triggerShellClasses,
        fieldHeightClasses[size],
        controlTextLeadingClasses[size],
        radiusClasses[size],
        gapClasses[size],
        paddingXClasses[density][size],
        // The notch draws the ring when it draws the edge.
        notched ? '' : fieldRingClasses,
        // An if/else rather than stacked variants: two Tailwind classes of
        // equal specificity resolve by their order in the generated sheet.
        disabled
          ? (notched ? fieldSheetDisabledClasses : disabledClasses)[variant]
          : readOnly
            ? notched
              ? `${fieldSheetReadOnlyClasses[variant]} ${readOnlyFilterClasses}`
              : fieldReadOnlyClasses[variant]
            : `${(notched ? fieldSheetClasses : fieldRestClasses)[variant]} ${glowClasses}`
      )}
    >
      <Popover.Trigger
        id={triggerId}
        ref={triggerRef}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy ?? (label ? `${labelId} ${triggerId}` : undefined)}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        aria-invalid={isInvalid || undefined}
        // What a resting label reads the picker's emptiness through: the
        // same attribute a Select's trigger carries, so one rule serves both.
        data-placeholder={empty || undefined}
        className={cx(
          'flex min-w-0 flex-1 items-center bg-transparent text-start [font:inherit] text-inherit',
          gapClasses[size],
          '[outline:none]',
          inert ? 'cursor-default' : 'cursor-pointer',
          rests ? 'neba-float-control' : ''
        )}
      >
        {startIcon ? (
          <span className="flex h-[1lh] shrink-0 items-center text-(--neba-muted-fg) transition-[color] duration-(--neba-duration) group-focus-within:text-(--n-accent)">
            {startIcon}
          </span>
        ) : null}
        {/* The value and, under it, every value it could be. */}
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            data-placeholder={empty || undefined}
            className={cx('w-full truncate', empty ? 'text-(--neba-muted-fg)' : 'text-(--neba-fg)')}
          >
            {display}
          </span>
          {/* A resting label stands where the value will be. */}
          <WidthSizer samples={rests ? [...(samples ?? []), label] : (samples ?? [])} />
        </span>
      </Popover.Trigger>

      {clearable ? (
        !empty && !inert ? (
          <button
            type="button"
            aria-label={clearLabel}
            className={cx(chipRemoveClasses, 'text-(--neba-muted-fg)')}
            onClick={(event) => {
              event.stopPropagation();
              onClear();
            }}
          >
            <CloseIcon />
          </button>
        ) : (
          // The ×'s room, kept while there is nothing to clear: the × is
          // outside the width sizer, so a picker grew when a value arrived.
          <span aria-hidden="true" className={cx(chipRemoveClasses, 'invisible')} />
        )
      ) : null}

      {notched ? (
        <FieldNotch
          label={label}
          variant={variant}
          disabled={disabled}
          readOnly={readOnly}
          rests={rests}
          labelId={labelId}
          htmlFor={triggerId}
        />
      ) : null}
    </span>
  );

  return (
    <Field.Root
      disabled={disabled}
      invalid={isInvalid}
      className={cx(
        // `relative` for the validation input below, which sits inside the field
        // so a browser's message about it points at the field.
        'relative flex-col align-top',
        stackGapClasses[size],
        fullWidth ? 'flex w-full' : 'inline-flex',
        className
      )}
      style={{
        ...surfaceSlots(family, elevation),
        ...(inert ? undefined : fieldSpotlightSlot),
        ...style
      }}
      {...props}
    >
      {label && !notched ? (
        <Field.Label
          id={labelId}
          htmlFor={triggerId}
          className={cx(
            metaTextClasses[size],
            'font-medium',
            disabled ? 'text-(--neba-disabled-fg)' : 'text-(--neba-fg)'
          )}
        >
          {label}
        </Field.Label>
      ) : null}

      <Popover.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
        {notched ? (
          <NotchFrame label={label} size={size} density={density} variant={variant}>
            {shell}
          </NotchFrame>
        ) : (
          shell
        )}

        <Popover.Portal>
          {/* `neba-portal` is a hook, not a style: a portalled popup leaves the
              subtree a host may have scoped its CSS reset to. */}
          <Popover.Positioner
            className="neba-portal z-(--neba-z-portal) [outline:none]"
            // What the popup hangs off: the field's edge, where a Select's list
            // starts, rather than the trigger button inside its padding. Found
            // when the popup opens rather than held in a ref, since nothing in
            // this module may call a hook a server build lacks.
            anchor={() => document.getElementById(triggerId)?.parentElement ?? null}
            sideOffset={sideOffset}
            align="start"
          >
            <Popover.Popup
              // The popup is a dialog, and a dialog is named: by the field's
              // label, or by the name the caller gave the picker.
              aria-labelledby={ariaLabelledBy ?? (label ? labelId : undefined)}
              aria-label={ariaLabelledBy || label ? undefined : ariaLabel}
              // Off unless the caller asks: a date picker's calendar takes the
              // focus into its grid itself, and Base UI's own move would land
              // on the popup element and run *after* the grid's, undoing it.
              initialFocus={initialFocus}
              className={cx(
                pickerPopupClasses,
                radiusClasses[size],
                popupPaddingClasses[size],
                controlTextLeadingClasses[size],
                popupClassName
              )}
              style={popupSlots(family, 3)}
            >
              {children}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      {description ? (
        <Field.Description
          id={descriptionId}
          className={cx(metaTextClasses[size], 'text-(--neba-muted-fg)')}
        >
          {description}
        </Field.Description>
      ) : null}

      {hasError ? (
        <Field.Error id={errorId} match className={cx(metaTextClasses[size], 'text-(--n-accent)')}>
          {error}
        </Field.Error>
      ) : (
        // What the field's own validation says, and an error a `Form` was handed
        // under the picker's `name`: a required picker left empty, or a server's
        // answer about it. Base UI draws it only while the field is invalid.
        <Field.Error className={cx(metaTextClasses[size], 'text-(--n-accent)')} />
      )}

      {/*
        The field a `Form` knows about.

        Base UI's Form collects values, runs validation and hands out its
        `errors` through the fields registered with it, and a trigger that is a
        button registers nothing — so a picker inside a Form was missing from
        `onSubmit`, did not hold the submit when it was required and empty, and
        never showed `errors[name]`. This is a real input for it to register: it
        carries the first value under the picker's `name`, submits it natively as
        the hidden input it replaces did, and is `required` when the picker is.
        It is empty exactly when that value is. Without a `name` it is drawn only
        to hold a required submit back.

        Not `type="hidden"`, which a form never validates, and not
        `display: none`, which cannot take the focus: a submit that finds it
        invalid focuses it, and it hands the focus straight on to the trigger. A
        read-only picker is left out of validation, as a read-only input is,
        because a reader cannot fill it in.
      */}
      {first || (required && !inert) ? (
        <Field.Control
          aria-hidden="true"
          tabIndex={-1}
          name={first?.name}
          value={first ? first.value : empty ? '' : 'chosen'}
          required={required && !inert}
          readOnly={readOnly}
          data-neba-repeats={repeats && first ? '' : undefined}
          // By id rather than through a second ref on the trigger: the caller's
          // `triggerRef` is theirs, and the id is already the shell's.
          onFocus={() => document.getElementById(triggerId)?.focus()}
          className="pointer-events-none absolute start-0 bottom-0 size-px overflow-hidden opacity-0 [clip-path:inset(50%)]"
        />
      ) : null}

      {rest.map((entry, index) => (
        // Disabled with the picker, which is what keeps a disabled field out of
        // the form: a hidden input went out with it whatever the picker said.
        <input
          key={index}
          type="hidden"
          name={entry.name}
          value={entry.value}
          disabled={disabled}
        />
      ))}
    </Field.Root>
  );
}

/* ---------------------------------------------------------------------------
 * The footer
 * ------------------------------------------------------------------------- */

/**
 * The row of shortcuts under a picker's panel.
 *
 * A hairline above it rather than a gap, because the actions act on the panel
 * and a gap would read as a second popup stacked under the first.
 */
export function PickerFooter({ size, children }: { size: NebaSize; children: React.ReactNode }) {
  return (
    <div
      className={cx(
        'flex items-center justify-end border-t pt-1.5',
        '[border-color:var(--n-line)]',
        gapClasses[size]
      )}
    >
      {children}
    </div>
  );
}

/**
 * The window width below which a popup that sets two things side by side sets
 * them one above the other instead: a DateTimePicker's clock goes under its
 * calendar, and a DateRangePicker shows one month with its presets above it.
 * Side by side, both are wider than a phone at every size but `xs`.
 */
export const stackedPopupBelow: NebaBreakpoint = 'sm';

/** The hairline between a calendar and the clock beside it, or under it. */
export function PickerDivider({ horizontal = false }: { horizontal?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cx(horizontal ? 'h-px' : 'w-px', 'self-stretch bg-(--n-line)')}
    />
  );
}
