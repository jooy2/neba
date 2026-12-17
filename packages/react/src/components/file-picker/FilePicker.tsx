'use client';

import * as React from 'react';
import { Field } from '@base-ui/react/field';
import { formatFileSize } from './formatFileSize.js';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { useDropZone } from '../../internal/drop.js';
import { glowClasses, spotlightSlot, trackPointer } from '../../internal/glow.js';
import { CloseIcon } from '../../internal/icons.js';
import { fileMessages, fillMessage, useMessages } from '../../internal/i18n.js';
import {
  controlTextLeadingClasses,
  cx,
  disabledClasses,
  gapClasses,
  hasContent,
  hitAreaClasses,
  iconClasses,
  metaTextClasses,
  radiusClasses,
  readOnlyFilterClasses,
  sheetTitleClasses,
  stackGapClasses,
  surfaceClasses,
  surfaceSlots,
  transitionClasses
} from '../../internal/styles.js';
import type {
  NebaColor,
  NebaDensity,
  NebaElevation,
  NebaSize,
  NebaStyleProps
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useFieldsetDisabled } from '../../internal/fieldset.js';

/** Why a file was turned away. One reason per file, in the order they are checked. */
export type FileRejectionReason = 'type' | 'size' | 'count';

export interface FileRejection {
  file: File;
  reason: FileRejectionReason;
}

export interface FilePickerProps
  extends
    NebaStyleProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, 'color' | 'defaultValue' | 'title' | 'children'> {
  /**
   * Drop shadow depth. `0` (the default) is flat.
   * @default 0
   */
  elevation?: NebaElevation;
  /**
   * Which files the browser's own picker offers, in the `accept` grammar —
   * `'image/*,.pdf'`. Dropped files are checked against it too, which the
   * attribute alone does not do.
   */
  accept?: string;
  /** Whether more than one file may be chosen. @default false */
  multiple?: boolean;
  /** The largest a single file may be, in bytes. */
  maxSize?: number;
  /**
   * How many files may be held at once, counted only when `multiple` is on,
   * and checked against what is already chosen rather than against one drop.
   */
  maxFiles?: number;
  /** The chosen files. Use with `onFilesChange` for a controlled picker. */
  value?: readonly File[];
  /** The initially chosen files, for an uncontrolled one. */
  defaultValue?: readonly File[];
  onFilesChange?: (files: File[]) => void;
  /**
   * Called with everything that was turned away, and why. Without it a rejected
   * file disappears silently, which is the single worst thing a dropzone does.
   */
  onReject?: (rejections: FileRejection[]) => void;
  /** Label above the box. */
  label?: React.ReactNode;
  /** Helper text below the box. */
  description?: React.ReactNode;
  /** Error message below. Its presence also turns the picker invalid. */
  error?: React.ReactNode;
  /** Forces the invalid state without a message. Defaults to `!!error`. */
  invalid?: boolean;
  /** The line inside the box. Defaults to the `locale`'s sentence. */
  title?: React.ReactNode;
  /** The line under it — what is accepted, how big, how many. */
  hint?: React.ReactNode;
  /** The glyph above the title. Pass `null` for a box with no picture in it. */
  icon?: React.ReactNode;
  /**
   * Lists the chosen files under the box, each with a way to remove it.
   * @default true
   */
  showList?: boolean;
  /**
   * Accessible name of a file's remove button. Receives the file's name, and
   * overrides the `locale`'s words.
   */
  removeLabel?: (name: string) => string;
  /**
   * Which language the box's own words are in — the line inside it and the
   * remove buttons — as a BCP 47 tag. Unsupported tags fall back to English.
   */
  locale?: string;
  /** Stretches to the width of the container. @default true */
  fullWidth?: boolean;
  /** Unavailable. */
  disabled?: boolean;
  /** The files are shown but cannot be added to or removed. */
  readOnly?: boolean;
  /** Whether a file must be chosen before the form is submitted. */
  required?: boolean;
  /**
   * Identifies the field when a form is submitted. Inside a `Form`, the files
   * reach `onSubmit` under it as a `File[]`, one file or none included, and an
   * entry under it in the Form's `errors` is drawn under the box.
   */
  name?: string;
  /**
   * The id of the zone's button rather than of the root, so a `<label>` written
   * elsewhere can point at the control. Generated when left out.
   */
  id?: string;
}

/**
 * The box's inner padding. Its own ladder rather than Box's, because a dropzone
 * is sized by the gesture it has to catch rather than by what is written in it:
 * a target the height of one line of text is a target you miss.
 */
const zonePaddingClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'p-4', sm: 'p-5', md: 'p-6', lg: 'p-8', xl: 'p-10' },
  compact: { xs: 'p-2', sm: 'p-3', md: 'p-4', lg: 'p-5', xl: 'p-6' }
};

/**
 * The three weights, said the way a *container* says them — the sheet is never
 * dyed, exactly as on Box. What is dropped on it is other people's content.
 *
 * The dashed edge is the one thing all three share, and the one place the
 * library draws a line that is not solid. It is not decoration: a dashed
 * rectangle is the established sign for "this area accepts a drop", and a
 * dropzone that looks like a Card is a Card nobody tries to drop on.
 */
const zoneRestClasses: Record<NonNullable<NebaStyleProps['variant']>, string> = {
  solid:
    surfaceClasses +
    ' border-2 border-dashed text-(--neba-fg) bg-(--n-panel-hover) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)]',
  outline:
    surfaceClasses +
    ' border-2 border-dashed text-(--neba-fg) bg-(--n-panel) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)]',
  text: 'border-2 border-dashed text-(--neba-fg) bg-transparent [border-color:var(--n-line)]'
};

const zoneHoverClasses: Record<NonNullable<NebaStyleProps['variant']>, string> = {
  solid: 'hover:bg-(--n-panel-press) hover:[border-color:var(--n-line-hover)]',
  outline: 'hover:bg-(--n-panel-hover) hover:[border-color:var(--n-line-hover)]',
  text: 'hover:bg-(--n-soft) hover:[border-color:var(--n-line-hover)]'
};

/**
 * While a file is over the box.
 *
 * Colour and edge only, and the same two the hover state already uses, one step
 * further along — a dropzone that grows or lifts under the pointer moves the
 * target while the reader is aiming at it.
 */
const zoneOverClasses = 'bg-(--n-soft-press) [border-color:var(--n-ring)]';

function UploadIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 10.5V2.75m0 0L5.25 5.5M8 2.75 10.75 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.75 9.75v1.75a1.75 1.75 0 0 0 1.75 1.75h7a1.75 1.75 0 0 0 1.75-1.75V9.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Whether a file matches an `accept` string.
 *
 * The browser applies `accept` to its own picker and to nothing else, so a file
 * that arrives by drag has never been checked against it. This is that check:
 * the same three forms the attribute takes — `.ext`, `type/subtype`, `type/*`.
 */
function matchesAccept(file: File, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  return accept
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((entry) => {
      if (entry.startsWith('.')) {
        return name.endsWith(entry);
      }
      if (entry.endsWith('/*')) {
        return type.startsWith(`${entry.slice(0, -1)}`);
      }
      return type === entry;
    });
}

/**
 * A box you drop files on, or click to open the file dialog.
 *
 * There is no Base UI primitive under this, and the fallback the library allows
 * — plain React and DOM — is the right one: a dropzone is a `<div>` listening
 * for four drag events and an `<input type="file">` it clicks for you. There is
 * no popup to position, no focus to trap and no roving anything.
 *
 * What that leaves is the part every hand-rolled dropzone gets wrong. The drag
 * counter is one of them: `dragenter` and `dragleave` both fire as the pointer
 * crosses a *child* of the zone, so a zone that toggles a boolean flickers the
 * whole time a file is being dragged across its own contents. Counting them is
 * the fix. The other is `accept`, which the browser enforces on its own dialog
 * and never on a drop, so a dropzone that only sets the attribute accepts
 * anything the moment a file arrives by drag.
 *
 * The shell is a `<div>` and the pressable area inside it is a real `<button>`,
 * with the file list outside that button — the same shape Chip and ListItem
 * use, because the remove buttons cannot be nested inside the browse button.
 */
export const FilePicker = React.forwardRef<HTMLInputElement, FilePickerProps>(
  function FilePicker(rawProps, ref) {
    const {
      variant = 'outline',
      size = 'md',
      color = 'primary',
      density = 'default',
      elevation = 0,
      accept,
      multiple = false,
      maxSize,
      maxFiles,
      value,
      defaultValue,
      onFilesChange,
      onReject,
      label,
      description,
      error,
      invalid,
      title,
      hint,
      icon,
      showList = true,
      removeLabel: removeLabelProp,
      fullWidth = true,
      disabled: disabledProp,
      readOnly = false,
      required = false,
      name,
      id,
      locale,
      className,
      style,
      ...props
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale']);

    // A disabled Fieldset around the picker disables it too: Base UI's own
    // Fieldset stops the fields it knows, and a drop zone is not one of them.
    const disabled = useFieldsetDisabled(disabledProp);
    const messages = useMessages(fileMessages, locale);
    const removeLabel =
      removeLabelProp ?? ((fileName: string) => fillMessage(messages.remove, { name: fileName }));

    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);
    // The list last written into the input, and whether the `change` it is
    // saying about that is in flight.
    const synced = React.useRef<File[] | null>(null);
    const echoing = React.useRef(false);

    const [uncontrolled, setUncontrolled] = React.useState<File[]>(() => [...(defaultValue ?? [])]);
    // The copy is what stops a caller's array being the one held here, and it has
    // to be memoised: the handlers below close over this list, and a fresh array
    // every render would rebuild all of them every render.
    const files = React.useMemo(() => (value ? [...value] : uncontrolled), [value, uncontrolled]);

    const hasError = hasContent(error);
    const isInvalid = invalid ?? hasError;
    // Invalid re-points the whole slot family at `danger`, so the edge, the ring
    // and the message all turn over together — the same wiring TextField uses.
    const family: NebaColor = isInvalid ? 'danger' : color;
    const inert = disabled || readOnly;
    const descriptionId = React.useId();
    const labelId = React.useId();
    const errorId = React.useId();
    const generatedZoneId = React.useId();
    const zoneId = id ?? generatedZoneId;

    const commit = React.useCallback(
      (next: File[]) => {
        if (!value) {
          setUncontrolled(next);
        }
        onFilesChange?.(next);
      },
      [onFilesChange, value]
    );

    /**
     * Sorts an incoming batch into kept and rejected.
     *
     * The count is checked against what is *already* held rather than against the
     * batch, which is the difference between "you may drop five files" and "you
     * may end up with five files" — only the second is what `maxFiles` means.
     */
    const accepting = React.useCallback(
      (incoming: File[]) => {
        const kept: File[] = [];
        const rejections: FileRejection[] = [];
        const room = multiple ? (maxFiles ?? Number.POSITIVE_INFINITY) : 1;
        const held = multiple ? files.length : 0;

        for (const file of incoming) {
          if (accept && !matchesAccept(file, accept)) {
            rejections.push({ file, reason: 'type' });
          } else if (maxSize !== undefined && file.size > maxSize) {
            rejections.push({ file, reason: 'size' });
          } else if (held + kept.length >= room) {
            rejections.push({ file, reason: 'count' });
          } else {
            kept.push(file);
          }
        }

        return { kept, rejections };
      },
      [accept, files.length, maxFiles, maxSize, multiple]
    );

    const add = React.useCallback(
      (incoming: File[]) => {
        const { kept, rejections } = accepting(incoming);

        if (rejections.length > 0) {
          onReject?.(rejections);
        }
        if (kept.length > 0) {
          commit(multiple ? [...files, ...kept] : kept);
        }
      },
      [accepting, commit, files, multiple, onReject]
    );

    // The depth count behind `over`, and the document listeners that put it out
    // when a drag is abandoned rather than dropped, are `internal/drop.ts`' —
    // a PromptInput's shell is the same box.
    const { over, handlers } = useDropZone(inert ? undefined : add);

    const zoneRef = React.useRef<HTMLButtonElement | null>(null);
    const listRef = React.useRef<HTMLUListElement | null>(null);
    /*
     * The row a removal took the focus out of. Its remove button leaves the
     * document with the row, which drops the focus to the page, so once the list
     * has been redrawn the focus goes to the remove button now in that place —
     * the next file, or the one before it when the last was removed — and to
     * the drop zone once there is nothing left.
     */
    const refocusAt = React.useRef<number | null>(null);

    useLayoutEffectOnClient(() => {
      const at = refocusAt.current;

      if (at === null) {
        return;
      }

      refocusAt.current = null;

      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('li button') ?? [];
      const next = buttons[Math.min(at, buttons.length - 1)] ?? zoneRef.current;

      next?.focus();
    }, [files]);

    /*
     * The real input holds exactly the files in the list. A form reads its
     * `files`, and the input only ever had the last batch the browser dialog
     * handed it: nothing dropped, and every file removed from the list still
     * there. So the list is written back into it whenever it changes, and again
     * when the dialog is dismissed, because opening it cleared the input first.
     */
    const syncInput = React.useCallback(() => {
      const input = inputRef.current;

      if (!input || typeof DataTransfer === 'undefined') {
        return;
      }

      try {
        const transfer = new DataTransfer();

        files.forEach((one) => transfer.items.add(one));
        input.files = transfer.files;

        // A list that changed by a drop or a remove button changed the field
        // without a `change` from the input, which is what tells the Form to
        // check the field again and to drop an error it was handed for it. So
        // the input says so, and the handler below lets its own word pass.
        if (synced.current !== null && synced.current !== files) {
          echoing.current = true;
          input.dispatchEvent(new Event('change', { bubbles: true }));
          echoing.current = false;
        }

        synced.current = files;
      } catch {
        // A browser that will not let a script set an input's files. The list
        // and `onFilesChange` still have every file.
      }
    }, [files]);

    React.useEffect(() => {
      syncInput();

      const input = inputRef.current;

      input?.addEventListener('cancel', syncInput);

      return () => input?.removeEventListener('cancel', syncInput);
    }, [syncInput]);

    const browse = () => {
      if (inert) {
        return;
      }
      // Cleared first, so choosing the same file twice in a row still fires
      // `change` — the input holds its value otherwise and the second pick is
      // silently dropped.
      if (inputRef.current) {
        inputRef.current.value = '';
        inputRef.current.click();
      }
    };

    const zoneClassNames = cx(
      'flex w-full flex-col items-center justify-center text-center',
      'cursor-pointer select-none',
      zonePaddingClasses[density][size],
      radiusClasses[size],
      gapClasses[size],
      transitionClasses,
      iconClasses,
      'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2',
      // An if/else rather than stacked variants: two Tailwind classes of equal
      // specificity resolve by their order in the generated stylesheet.
      disabled
        ? `${disabledClasses[variant]} border-2 border-dashed`
        : readOnly
          ? `${zoneRestClasses[variant]} ${readOnlyFilterClasses} cursor-default`
          : zoneRestClasses[variant],
      !inert ? `${zoneHoverClasses[variant]} ${glowClasses}` : '',
      over && !inert ? zoneOverClasses : ''
    );

    // Set at the title's size, so the glyph is 1.8 times the title under it
    // rather than 1.8 times whatever text is around the picker; greyed with the
    // rest of a disabled box.
    const glyphClassNames =
      'flex items-center [&_svg]:size-[1.8em] ' +
      sheetTitleClasses[size] +
      (disabled ? ' text-(--neba-disabled-fg)' : ' text-(--n-accent)');

    return (
      // A field a Base UI Form knows about, under `name`: the input below is
      // its control, so a submit checks it and focuses it, and an entry in the
      // Form's `errors` finds it.
      <Field.Root
        name={name}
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
          ...(inert ? undefined : spotlightSlot),
          ...style
        }}
        {...props}
      >
        {hasContent(label) ? (
          <span
            id={labelId}
            className={
              metaTextClasses[size] +
              ' font-medium ' +
              (disabled ? 'text-(--neba-disabled-fg)' : 'text-(--neba-fg)')
            }
          >
            {label}
          </span>
        ) : null}

        {/* The drag listeners belong to the shell rather than to the button: a
          drop is a gesture over an *area*, and the file list under the box is
          part of the same area as far as the pointer is concerned. */}
        <div className={`flex w-full flex-col ${stackGapClasses[size]}`} {...handlers}>
          <button
            ref={zoneRef}
            // The spotlight, and only the spotlight: pressing the zone opens a
            // file dialog, and an afterglow draining behind it is light on a
            // page nobody is looking at.
            onPointerMove={trackPointer(undefined, !inert)}
            type="button"
            id={zoneId}
            disabled={disabled}
            // The label first and then what the box says, so two pickers on one
            // form are told apart by what each is for rather than both being
            // "Drop files here".
            aria-labelledby={hasContent(label) ? `${labelId} ${zoneId}` : undefined}
            aria-describedby={
              (hasContent(description) || hasError ? descriptionId + ' ' : '') + errorId
            }
            aria-invalid={isInvalid || undefined}
            className={zoneClassNames}
            onClick={browse}
          >
            {icon === undefined ? (
              <span className={glyphClassNames}>
                <UploadIcon />
              </span>
            ) : hasContent(icon) ? (
              <span className={glyphClassNames}>{icon}</span>
            ) : null}

            <span className={`font-medium ${sheetTitleClasses[size]}`}>
              {title ?? messages.title}
            </span>

            {hasContent(hint) ? (
              <span className={`text-(--neba-muted-fg) ${metaTextClasses[size]}`}>{hint}</span>
            ) : null}
          </button>

          {/*
          The real control, kept off-screen rather than hidden: `display: none`
          and `visibility: hidden` both make an input unfocusable in some
          browsers, and this one still has to be reachable to a form and to a
          `required` validation message.
        */}
          <Field.Control
            ref={inputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            required={required && files.length === 0}
            // Only `disabled` takes it out of the form. A read-only picker still
            // submits what it holds; it only stops taking new files.
            disabled={disabled}
            tabIndex={-1}
            aria-hidden="true"
            // A Form hands `onSubmit` what the input holds as a list, as
            // `FormData.getAll` reads it, rather than the one path it reports.
            data-neba-repeats=""
            className="absolute size-px overflow-hidden opacity-0 [clip-path:inset(50%)]"
            // A Form focuses the field a submit found empty; the box is what
            // takes a file.
            onFocus={() => zoneRef.current?.focus()}
            onChange={(event) => {
              if (!echoing.current) {
                add(Array.from(event.target.files ?? []));
              }
            }}
          />

          {showList && files.length > 0 ? (
            <ul
              ref={listRef}
              role="list"
              className={`flex w-full flex-col ${stackGapClasses[size]} m-0 list-none p-0`}
            >
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                  className={
                    'flex w-full items-center gap-2 px-2 py-1.5 ' +
                    radiusClasses.xs +
                    ' ' +
                    controlTextLeadingClasses[size] +
                    ' bg-(--n-soft) text-(--neba-fg)'
                  }
                >
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <span
                    className={`shrink-0 text-(--neba-muted-fg) tabular-nums ${metaTextClasses[size]}`}
                  >
                    {formatFileSize(file.size)}
                  </span>
                  {inert ? null : (
                    <button
                      type="button"
                      aria-label={removeLabel(file.name)}
                      className={
                        'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full ' +
                        // Drawn at the size of the name beside it, pressed at the
                        // size of a finger.
                        hitAreaClasses +
                        // Muted until the pointer is on it, in colour rather
                        // than in opacity.
                        ' size-[1.3em] text-(--neba-muted-fg) ' +
                        '[transition:color_var(--neba-duration)_var(--neba-ease)] ' +
                        '[&_svg]:size-[0.9em] ' +
                        'hover:text-(--neba-fg) focus-visible:text-(--neba-fg) ' +
                        'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-1'
                      }
                      onClick={(event) => {
                        refocusAt.current =
                          event.currentTarget === document.activeElement ? index : null;
                        commit(files.filter((_, at) => at !== index));
                      }}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {hasContent(description) && !hasError ? (
          <span id={descriptionId} className={`${metaTextClasses[size]} text-(--neba-muted-fg)`}>
            {description}
          </span>
        ) : null}

        {hasError ? (
          <span id={descriptionId} className={`${metaTextClasses[size]} text-(--n-accent)`}>
            {error}
          </span>
        ) : (
          // No message of our own, so whatever the field's validity has: the
          // browser's text for a required picker left empty, or the entry a
          // Form's `errors` put here. Nothing at all while the field is valid.
          <Field.Error id={errorId} className={`${metaTextClasses[size]} text-(--n-accent)`} />
        )}
      </Field.Root>
    );
  }
);
