'use client';

import * as React from 'react';
import { Select as BaseUISelect } from '@base-ui/react/select';
import { Field } from '@base-ui/react/field';
import { CheckIcon, CheckMark, ChevronIcon } from '../../internal/icons.js';
import { WidthSizer, widestSamples } from '../../internal/sizer.js';
import {
  controlTextLeadingClasses,
  cx,
  disabledClasses,
  fieldHeightClasses,
  fieldReadOnlyClasses,
  fieldRestClasses,
  fieldRingClasses,
  fieldSheetClasses,
  fieldSheetDisabledClasses,
  fieldSheetReadOnlyClasses,
  gapClasses,
  hasContent,
  metaTextClasses,
  paddingXClasses,
  popupFadeClasses,
  radiusClasses,
  readOnlyFilterClasses,
  stackGapClasses,
  surfaceClasses,
  selectTriggerClasses,
  surfaceSlots,
  tickRadiusClasses,
  transitionClasses
} from '../../internal/styles.js';
import type {
  NebaColor,
  NebaElevation,
  NebaFieldSlot,
  NebaLabelPlacement,
  NebaSlots,
  NebaStyleProps
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { FieldNotch, NotchFrame } from '../../internal/notch.js';
import { fieldSpotlightSlot, glowClasses, trackPointer } from '../../internal/glow.js';
import { useFieldsetDisabled } from '../../internal/fieldset.js';

/**
 * What a Select's value may be.
 *
 * Deliberately not generic over arbitrary objects. A select is a form control,
 * its value is what a form submits, and every escape from that — object values,
 * custom equality, a stringifier for the trigger — buys flexibility by making
 * the common case harder to write. Keep the identifier here and look the object
 * up on the other side.
 */
export type SelectValue = string | number;

/** One value, or an array of them, depending on `multiple`. */
type SelectSelection<Multiple extends boolean | undefined> = Multiple extends true
  ? SelectValue[]
  : SelectValue | null;

/**
 * What marks a row as chosen.
 *
 * `check` ticks the chosen rows and leaves the others bare. `checkbox` and
 * `radio` draw the control on every row, empty until the row is chosen, so the
 * list says before anything is pressed whether it takes one answer or several.
 */
export type SelectIndicator = 'check' | 'checkbox' | 'radio';

export interface SelectOption {
  /** Submitted, and what `value` / `onValueChange` speak in. */
  value: SelectValue;
  /** Shown in the list and in the trigger. Defaults to the value itself. */
  label?: React.ReactNode;
  /** Unavailable, but still listed — the option exists, it just cannot be picked. */
  disabled?: boolean;
  /**
   * A heading over this option and the ones next to it that name the same
   * group: time zones under their region, fonts under their family.
   *
   * A group is a **run of adjacent options**, so the array's order is the
   * list's order and nothing is ever moved out from under a caller. Two runs
   * naming the same group draw two headings, which is the array saying the
   * options are not together.
   *
   * The heading is a heading and not a row: it cannot be highlighted, chosen
   * or reached by typeahead.
   */
  group?: string;
}

/** The options in the order they were given, cut into runs by their `group`. */
interface SelectGroup {
  label: string | undefined;
  items: SelectOption[];
}

function groupOptions(items: readonly SelectOption[]): SelectGroup[] {
  const groups: SelectGroup[] = [];

  for (const item of items) {
    const current = groups.at(-1);

    if (current && current.label === item.group) current.items.push(item);
    else groups.push({ label: item.group, items: [item] });
  }

  return groups;
}

/**
 * The parts a Select draws behind its root.
 *
 * `control` is the trigger — the box the reader presses, which is a TextField's
 * shell to the pixel and is styled as one. `popup` and `item` are portalled, so
 * they render at the end of `<body>` and a descendant selector written against
 * the root will not reach them; these are the only way in.
 */
export type SelectSlot = NebaFieldSlot | 'popup' | 'item';

export interface SelectProps<Multiple extends boolean | undefined = false>
  extends
    NebaStyleProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, 'color' | 'defaultValue' | 'children'> {
  /**
   * The options, as data. There is no `<Select.Option>` to compose: what a
   * caller has is almost always an array already, and the list has to be
   * available to the trigger before the popup has ever been opened.
   */
  items: readonly SelectOption[];
  /**
   * Whether more than one value may be chosen. The value becomes an array, the
   * trigger lists the chosen labels in the order they were chosen, and a form
   * submits one entry per value under `name`.
   * @default false
   */
  multiple?: Multiple;
  /** The chosen value. Use with `onValueChange` for a controlled select. */
  value?: SelectSelection<Multiple> | null;
  /** The initially chosen value, for an uncontrolled select. */
  defaultValue?: SelectSelection<Multiple> | null;
  onValueChange?: (value: SelectSelection<Multiple>) => void;
  /**
   * What marks a row as chosen: a tick on the chosen rows, or a control on
   * every row. The control follows `multiple`, so a multiple select takes
   * `checkbox` and a single one takes `radio`.
   * @default multiple ? 'checkbox' : 'check'
   */
  indicator?: Multiple extends true ? 'check' | 'checkbox' : 'check' | 'radio';
  /**
   * Whether choosing a row closes the popup. Left open, the list stays up
   * until the reader presses Escape, presses outside it or moves the focus
   * away.
   * @default !multiple
   */
  closeOnSelect?: boolean;
  /** Shown in the trigger while nothing is chosen. */
  placeholder?: React.ReactNode;
  /**
   * Drop shadow depth of the *trigger*. The popup has its own, fixed: it
   * genuinely floats above the page, which is the one case elevation is for.
   * @default 0
   */
  elevation?: NebaElevation;
  /** The select's name, wired to the trigger by Base UI's Field. */
  label?: React.ReactNode;
  /**
   * Where the label is drawn: above the trigger, in a notch cut into its top
   * edge, or inside it while nothing is chosen, the trigger does not hold the
   * focus and the list is closed. A
   * `startIcon` keeps a `float` label in the notch.
   * @default 'top'
   */
  labelPlacement?: NebaLabelPlacement;
  /** Helper text below the trigger. */
  description?: React.ReactNode;
  /** Error message below. Its presence also turns the select invalid. */
  error?: React.ReactNode;
  /** Forces the invalid state without a message. Defaults to `!!error`. */
  invalid?: boolean;
  /** Content placed before the value. Sized in `em`, so it tracks the text. */
  startIcon?: React.ReactNode;
  /** Stretches to the width of the container. */
  fullWidth?: boolean;
  /** Unavailable. */
  disabled?: boolean;
  /** The value is shown but cannot be changed. */
  readOnly?: boolean;
  /** Whether a value must be chosen before the form is submitted. */
  required?: boolean;
  /** Identifies the field when a form is submitted. */
  name?: string;
  /**
   * What the browser may fill the select in with, such as `country` or
   * `address-level1`. It is written on the hidden input that submits the
   * value, and an autofilled value that matches an option's value or label
   * chooses that option.
   */
  autoComplete?: string;
  /** The popup is open. Use with `onOpenChange` for a controlled popup. */
  open?: boolean;
  /** Whether the popup starts open. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  /**
   * Class names for the parts behind the root. `className` is the root — the
   * column holding the label, the trigger and the two lines under it — and the
   * trigger itself is `classNames.control`.
   */
  classNames?: NebaSlots<SelectSlot>;
}

/**
 * The popup is the one surface in the library that is *supposed* to float, so
 * unlike everything else it carries a shadow by default — at level 3, which is
 * as far as the scale goes without hovering.
 *
 * Every `--n-*` it reads is set on the popup itself rather than inherited from
 * the Field around it. A portalled popup renders at the end of `<body>`, so it
 * is outside the element the slots were declared on, and a `var()` with nothing
 * to resolve to is not a fallback — `border-color` collapses to `currentColor`
 * (a black hairline) and `background-color` to transparent. The highlight was
 * the worst of it: `--n-soft-hover` resolved to nothing, so hovering a row did
 * not light it at all.
 */
const popupClasses =
  surfaceClasses +
  ' max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain ' +
  'min-w-[var(--anchor-width)] border bg-(--n-panel-press) p-1 ' +
  '[border-color:var(--n-line)] ' +
  '[box-shadow:var(--neba-shadow-3),var(--neba-plate-glass)] ' +
  '[outline:none] ' +
  popupFadeClasses;

/**
 * A group's heading. The same treatment a MenuGroup's label has, indented to
 * the row text rather than to the sheet, so the heading and the options under
 * it share a left edge and the tick gutter stays empty.
 */
const groupLabelClasses =
  'py-1.5 pe-2 ps-7 font-semibold tracking-wide text-(--neba-muted-fg) uppercase';

/**
 * A row. `group` is what the box and the ring of a `checkbox` or `radio` row
 * read the row's `data-selected` through.
 */
const itemClasses =
  'group relative flex cursor-pointer items-center gap-2 select-none ' +
  'rounded-(--neba-radius-xs) py-1.5 pe-2 ps-7 ' +
  transitionClasses +
  // `data-highlighted` rather than `:hover`: it is also what the arrow keys
  // move, so the mouse and the keyboard light the same row.
  ' data-[highlighted]:bg-(--n-soft-hover) data-[highlighted]:text-(--n-on-tint) ' +
  'data-[disabled]:cursor-not-allowed data-[disabled]:text-(--neba-disabled-fg) ' +
  '[outline:none]';

/**
 * A ticked row says it is chosen in its text as well, since the tick is all
 * it has. A row with a control leaves the text alone: the control says it,
 * and a label that turned bold while the list stays open would widen the
 * popup under the pointer that chose it.
 */
const tickedTextClasses = 'data-[selected]:text-(--n-on-tint) data-[selected]:font-medium';

/**
 * The box of a `checkbox` row and the ring of a `radio` one: a Checkbox's and
 * a Radio's surface, in the slot the tick takes. They are pictures of the
 * row's state rather than controls of their own — the row is the option, and
 * a control inside an option would be a second thing to press — so both are
 * `aria-hidden` and follow the row's `data-selected` through `group-data-*`.
 *
 * Both stay mounted. The tick is drawn along its length and the dot grows from
 * the centre, as a Checkbox's and a Radio's do, so a row chosen while the list
 * stays open answers with the same motion the controls do.
 */
const controlBaseClasses =
  'absolute start-1.5 flex size-4 items-center justify-center border ' + transitionClasses;

const controlRestClasses =
  'bg-(--n-panel) [border-color:var(--n-line)] text-(--n-on-solid) ' +
  'group-data-[selected]:bg-(--n-fill) group-data-[selected]:[border-color:transparent]';

/** A disabled row drops the colour family, as a disabled Checkbox does. */
const controlDisabledClasses =
  'bg-transparent [border-color:var(--neba-disabled-border)] text-(--neba-disabled-fg) ' +
  'group-data-[selected]:bg-(--neba-disabled-bg)';

const boxMarkClasses =
  'flex size-[70%] items-center justify-center ' +
  '[&_path]:[stroke-dasharray:1] [&_path]:[stroke-dashoffset:1] ' +
  '[&_path]:[transition:stroke-dashoffset_var(--neba-duration)_var(--neba-ease)] ' +
  'group-data-[selected]:[&_path]:[stroke-dashoffset:0]';

/**
 * `neba-radio-dot` is the hook the forced-colours block paints a Radio's dot
 * through, and it holds here too: the dot has no size until its row is chosen.
 */
const ringDotClasses =
  'neba-radio-dot size-0 rounded-full bg-current ' +
  '[transition:width_var(--neba-duration)_var(--neba-ease),height_var(--neba-duration)_var(--neba-ease)] ' +
  'group-data-[selected]:size-1.5';

function RowControl({ kind, disabled }: { kind: 'checkbox' | 'radio'; disabled: boolean }) {
  const state = disabled ? controlDisabledClasses : controlRestClasses;

  if (kind === 'radio') {
    return (
      <span aria-hidden="true" className={`${controlBaseClasses} rounded-full ${state}`}>
        <span className={ringDotClasses} />
      </span>
    );
  }

  return (
    <span aria-hidden="true" className={`${controlBaseClasses} ${tickRadiusClasses.sm} ${state}`}>
      <span className={boxMarkClasses}>
        <CheckMark />
      </span>
    </span>
  );
}

/**
 * One value chosen from a list of them.
 *
 * The trigger is a TextField's shell wearing a chevron, on purpose: a form where
 * the select is a different height, radius or colour from the fields around it
 * is a form that looks assembled rather than designed.
 *
 * With `multiple` it holds a set instead, and the list stays up while the set
 * is built.
 *
 * Base UI owns everything hard about this — the popup's positioning and flipping,
 * the focus trap, typeahead, the hidden input that makes it submit — and the
 * work here is the surface it all wears.
 */
export const Select = React.forwardRef<HTMLButtonElement, SelectProps<boolean | undefined>>(
  function Select(rawProps, ref) {
    const {
      variant = 'outline',
      size = 'md',
      color = 'primary',
      density = 'default',
      elevation = 0,
      items,
      multiple,
      value,
      defaultValue,
      onValueChange,
      indicator,
      closeOnSelect,
      placeholder,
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
      name,
      autoComplete,
      open,
      defaultOpen,
      onOpenChange,
      id,
      className,
      classNames,
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...props
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'labelPlacement']);
    const disabled = useFieldsetDisabled(disabledProp);
    // A read-only trigger is a label that happens to be field-shaped, and a
    // disabled one has dropped the family the light would be drawn in.
    const lit = !disabled && !readOnly;

    const hasError = error !== undefined && error !== null && error !== false && error !== '';
    const isInvalid = invalid ?? hasError;
    // Invalid re-points the whole slot family at `danger`, so the edge, the ring
    // and the message all turn over together.
    const family: NebaColor = isInvalid ? 'danger' : color;

    const isMultiple = multiple === true;
    const closesOnSelect = closeOnSelect ?? !isMultiple;
    // The prop says whether a control is drawn, and `multiple` says which one:
    // a box on a single select, or a ring on a multiple one, would tell the
    // reader the opposite of what the list does.
    const mark: SelectIndicator =
      (indicator ?? (isMultiple ? 'checkbox' : 'check')) === 'check'
        ? 'check'
        : isMultiple
          ? 'checkbox'
          : 'radio';
    // A multiple select holds an array even when it holds nothing, which is
    // what Base UI reads the rows' state out of.
    const rootValue = isMultiple && value === null ? [] : value;
    const rootDefaultValue = isMultiple && defaultValue === null ? [] : defaultValue;
    // What closes a multiple select that should close on a choice: Base UI
    // closes a single select on its own and never a multiple one.
    const actionsRef = React.useRef<BaseUISelect.Root.Actions | null>(null);

    // Base UI reads this to render the chosen option's *label* in the trigger
    // rather than its raw value, which is the only way `<Select.Value>` can show
    // "Seoul" for `value="kr-11"` before the popup has ever been mounted.
    const baseItems = React.useMemo(
      () => items.map((item) => ({ label: item.label ?? String(item.value), value: item.value })),
      [items]
    );

    const groups = React.useMemo(() => groupOptions(items), [items]);

    /*
     * The rows, built once per list rather than once per render.
     *
     * Base UI mounts the popup and every row in it the first time the trigger
     * takes the focus, so that the first press opens a list that is already
     * there, and it keeps them mounted from then on. Built inline, every row
     * was a new element on every render of the Select after that, and React
     * rendered each of them again: a controlled Select of 250 countries in a
     * form rendered 250 rows on every keystroke in any other field. The same
     * elements are handed back now until the list, the size or the row's class
     * changes, and React skips them.
     */
    const itemClassName = classNames?.item;
    const list = React.useMemo(() => {
      const rowClasses = cx(itemClasses, mark === 'check' && tickedTextClasses, itemClassName);

      return groups.map((group, index) => {
        const options = group.items.map((item) => (
          <BaseUISelect.Item
            key={String(item.value)}
            value={item.value}
            disabled={item.disabled}
            className={rowClasses}
          >
            {mark === 'check' ? (
              <BaseUISelect.ItemIndicator className="absolute start-1.5 flex size-4 items-center justify-center">
                <CheckIcon />
              </BaseUISelect.ItemIndicator>
            ) : (
              <RowControl kind={mark} disabled={item.disabled === true} />
            )}
            <BaseUISelect.ItemText className="truncate">
              {item.label ?? String(item.value)}
            </BaseUISelect.ItemText>
          </BaseUISelect.Item>
        ));

        if (group.label === undefined) return options;

        return (
          <BaseUISelect.Group key={`${group.label}-${index}`}>
            <BaseUISelect.GroupLabel className={`${groupLabelClasses} ${metaTextClasses[size]}`}>
              {group.label}
            </BaseUISelect.GroupLabel>
            {options}
          </BaseUISelect.Group>
        );
      });
    }, [groups, itemClassName, mark, size]);

    // The trigger is a `<button>`, and a `<label>` cannot go inside one, so a
    // notched Select's frame holds the notch beside the trigger, and the frame
    // is what the edge answers the hover and the focus of.
    const notched = labelPlacement !== 'top' && hasContent(label);
    const rests = notched && labelPlacement === 'float' && !hasContent(startIcon);

    // Holds the trigger open at the width of the longest thing it could say, so
    // choosing a shorter option does not shrink the field out from under the
    // pointer that chose it.
    // A resting label stands where the value will be, so it is one of the
    // things the trigger could say.
    // Only the labels that could be the widest are laid out, since the widest
    // is the only one that reserves anything. A `fullWidth` select keeps them
    // too: inside a box sized by its content — a popover, an inline block, an
    // auto-width table cell — its width is still the widest label's, and
    // without them it would change with every option chosen.
    // A multiple select joins any number of labels, so it is held at the
    // widest single label too, and a longer list is cut short with an ellipsis
    // rather than pushing the field wider with every choice.
    const sizerSamples = React.useMemo(
      () =>
        widestSamples([
          ...items.map((item) => item.label ?? String(item.value)),
          ...(hasContent(placeholder) ? [placeholder] : []),
          ...(rests ? [label] : [])
        ]),
      [items, placeholder, rests, label]
    );

    const trigger = (
      <BaseUISelect.Trigger
        ref={ref}
        // The spotlight, and only the spotlight — see `internal/glow.ts`.
        onPointerMove={trackPointer(undefined, lit)}
        // A name written on the component is the control's name. On the root
        // it named a `<div>` nobody reads, and a Select with no visible label
        // — one in a table cell — had a trigger with no name at all.
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={cx(
          selectTriggerClasses,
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
              ? // Notched, the sheet has no filter of its own; the trigger takes
                // the desaturation here rather than the frame around it, which
                // would make the frame the root of the trigger's backdrop blur
                // and leave the blur nothing to blur.
                notched
                ? `${fieldSheetReadOnlyClasses[variant]} ${readOnlyFilterClasses} cursor-default`
                : `${fieldReadOnlyClasses[variant]} cursor-default`
              : `${(notched ? fieldSheetClasses : fieldRestClasses)[variant]} ${glowClasses}`,
          // The hook a resting label reads the select's emptiness through.
          rests ? 'neba-float-control' : '',
          classNames?.control
        )}
      >
        {startIcon ? (
          <span className="flex h-[1lh] shrink-0 items-center text-(--neba-muted-fg)">
            {startIcon}
          </span>
        ) : null}

        {/* The value, and under it every label it could hold. `min-w-0` on the
        column is what keeps the whole thing shrinkable when a narrow
        container asks it to be. */}
        <span className="flex min-w-0 flex-1 flex-col">
          <BaseUISelect.Value
            className={cx(
              // A joined list is longer than any sample, and `truncate` cuts
              // what is drawn without shrinking what the text asks for. No
              // width of its own, and the column's at least, keeps it out of
              // the trigger's measurement and still as wide as the trigger.
              isMultiple ? 'w-0 min-w-full' : 'w-full',
              'truncate text-start',
              // The placeholder is muted the same way a TextField's is, so an
              // empty select and an empty field read as equally empty.
              'data-[placeholder]:text-(--neba-muted-fg)'
            )}
            placeholder={placeholder}
          />
          <WidthSizer samples={sizerSamples} />
        </span>

        <BaseUISelect.Icon
          className={
            'flex h-[1lh] shrink-0 items-center text-(--neba-muted-fg) ' +
            // The chevron is the one thing here that may turn: it is a
            // glyph, not a label, and nothing about it resamples.
            '[transition:rotate_var(--neba-duration)_var(--neba-ease)] ' +
            'data-[popup-open]:rotate-180'
          }
        >
          <ChevronIcon />
        </BaseUISelect.Icon>
      </BaseUISelect.Trigger>
    );

    return (
      <Field.Root
        disabled={disabled}
        invalid={isInvalid}
        className={cx(
          'flex-col align-top',
          stackGapClasses[size],
          fullWidth ? 'flex w-full' : 'inline-flex',
          className ?? ''
        )}
        style={{
          ...surfaceSlots(family, elevation),
          ...(lit ? fieldSpotlightSlot : undefined),
          ...style
        }}
        {...props}
      >
        {label && !notched ? (
          <Field.Label
            className={cx(
              metaTextClasses[size],
              'font-medium',
              disabled ? 'text-(--neba-disabled-fg)' : 'text-(--neba-fg)',
              classNames?.label
            )}
          >
            {label}
          </Field.Label>
        ) : null}

        <BaseUISelect.Root<SelectValue, boolean>
          id={id}
          name={name}
          autoComplete={autoComplete}
          items={baseItems}
          multiple={isMultiple}
          value={rootValue}
          defaultValue={rootDefaultValue}
          onValueChange={(next, details) => {
            onValueChange?.(next);

            if (isMultiple && closesOnSelect && details.reason === 'item-press') {
              actionsRef.current?.close();
            }
          }}
          open={open}
          defaultOpen={defaultOpen}
          onOpenChange={(next, details) => {
            // A single select closes itself on a choice. Cancelled here, the
            // close never reaches the caller either, which is right: nothing
            // about the popup changed.
            if (!next && !closesOnSelect && details.reason === 'item-press') {
              details.cancel();
              return;
            }

            onOpenChange?.(next);
          }}
          actionsRef={actionsRef}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
        >
          {notched ? (
            <NotchFrame
              label={label}
              size={size}
              density={density}
              variant={variant}
              labelClassName={classNames?.label}
              className={cx(
                // The notch is beside the trigger rather than in it, so the
                // corners it inherits are the frame's, and the label is pressed
                // as the trigger is and shows the same cursor. The
                // desaturation is not here: see the trigger, and the notch.
                radiusClasses[size],
                disabled ? 'cursor-not-allowed' : readOnly ? 'cursor-default' : 'cursor-pointer'
              )}
            >
              {trigger}
              <FieldNotch
                label={label}
                variant={variant}
                disabled={disabled}
                readOnly={readOnly}
                rests={rests}
                beside
                labelClassName={classNames?.label}
              />
            </NotchFrame>
          ) : (
            trigger
          )}

          <BaseUISelect.Portal>
            {/* `neba-portal` is a hook, not a style: a portalled popup leaves the
              subtree its host may have scoped a CSS reset to, and this is what
              such a host can hang the same reset off. */}
            <BaseUISelect.Positioner
              className="neba-portal z-(--neba-z-portal) [outline:none]"
              sideOffset={6}
              alignItemWithTrigger={false}
            >
              <BaseUISelect.Popup
                className={cx(
                  popupClasses,
                  radiusClasses[size],
                  controlTextLeadingClasses[size],
                  classNames?.popup
                )}
                style={
                  {
                    ...surfaceSlots(family, 3),
                    // What a chosen box and ring fill with. Only a row with a
                    // control reads them.
                    '--n-fill': `var(--neba-${family}-fill)`,
                    '--n-on-solid': `var(--neba-${family}-on-solid)`
                  } as React.CSSProperties
                }
              >
                {list}
              </BaseUISelect.Popup>
            </BaseUISelect.Positioner>
          </BaseUISelect.Portal>
        </BaseUISelect.Root>

        {description ? (
          <Field.Description
            className={cx(metaTextClasses[size], 'text-(--neba-muted-fg)', classNames?.description)}
          >
            {description}
          </Field.Description>
        ) : null}

        {hasError ? (
          <Field.Error
            match
            className={cx(metaTextClasses[size], 'text-(--n-accent)', classNames?.error)}
          >
            {error}
          </Field.Error>
        ) : (
          // No message of our own, so whatever the validity has: the browser's
          // own text for a failed constraint, or the entry a Form's `errors`
          // put here. Renders nothing at all while the field is valid.
          <Field.Error
            className={cx(metaTextClasses[size], 'text-(--n-accent)', classNames?.error)}
          />
        )}
      </Field.Root>
    );
  }
  // `forwardRef` cannot pass a type parameter through, so the component is
  // given the generic signature it has: `multiple` decides what `value` and
  // `onValueChange` speak in, and which `indicator` makes sense.
) as <Multiple extends boolean | undefined = false>(
  props: SelectProps<Multiple> & React.RefAttributes<HTMLButtonElement>
) => React.ReactElement | null;
