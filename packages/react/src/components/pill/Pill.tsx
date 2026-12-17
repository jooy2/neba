'use client';

import * as React from 'react';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { trackPointer } from '../../internal/glow.js';
import { observeResize } from '../../internal/observe.js';
import {
  controlSlots,
  controlTextClasses,
  cx,
  gapClasses,
  hasContent,
  iconClasses,
  iconSizeClasses,
  insetRingClasses,
  metaTextClasses,
  paddingXClasses,
  pressTransitionClasses,
  sheetBodyClasses,
  surfaceClasses,
  transitionClasses
} from '../../internal/styles.js';
import type {
  NebaDensity,
  NebaElevation,
  NebaPosition,
  NebaSize,
  NebaStyleProps
} from '../../types.js';
import { inertValue } from '../../internal/inert.js';
import { useStyleDefaults } from '../../internal/defaults.js';

export interface PillProps
  extends
    NebaStyleProps,
    Omit<
      React.ComponentPropsWithoutRef<'div'>,
      // `title` is the tooltip attribute on every element; here it is the pill's
      // headline, and a `ReactNode` rather than a string.
      'color' | 'onClick' | 'title'
    > {
  /**
   * Drop shadow depth. `2` here, against the `0` everything else defaults to.
   *
   * That is not an inconsistency: a Pill is defined by not being part of the
   * page. Every other surface in the library rests on the page and earns its
   * separation from the acrylic edge, so a shadow is opt-in. This one hovers
   * over whatever is underneath it, and a lozenge floating flat on the content
   * it is floating over reads as a mistake.
   * @default 2
   */
  elevation?: NebaElevation;
  /**
   * The leading slot — a glyph, an avatar, a status dot, a photo.
   *
   * It is given a square box of its own and clipped to a circle, so an `<img>`
   * lands in it as readily as an icon does: the image fills the box and is
   * cropped rather than letterboxed, which is what a 20px avatar wants.
   */
  startIcon?: React.ReactNode;
  /** The trailing slot. Outside the pressable area, so it can be a control. */
  endIcon?: React.ReactNode;
  /**
   * The headline in the middle — what the pill is currently about.
   *
   * A prop rather than something to compose, for the reason Card's title is one:
   * the arrangement is fixed and what a caller wants to decide is what goes in
   * each slot. Almost every pill is a line of text and an optional second line
   * under it, and spelling that as children means every caller inventing their
   * own centring and type scale.
   */
  title?: React.ReactNode;
  /** The second line, under the title. One step down and lighter. */
  description?: React.ReactNode;
  /**
   * The second half, revealed when `expanded`.
   *
   * The pill grows downward into it rather than swapping to a different shape:
   * one object saying more, which is the whole idea being borrowed here.
   */
  details?: React.ReactNode;
  /** Whether `details` is showing. @default false */
  expanded?: boolean;
  /**
   * How it sits in the page's scroll. `fixed` pins it against the viewport and
   * centres it horizontally, which is the arrangement this shape exists for.
   * @default 'static'
   */
  position?: NebaPosition;
  /** Which edge it is held against when `position` is not `static`. @default 'top' */
  side?: 'top' | 'bottom';
  /**
   * Keeps it clear of a phone's home indicator and notch, on a page laid out
   * under them with `viewport-fit=cover`, by adding the screen's
   * `env(safe-area-inset-*)` on the edge it is held against. Only a `fixed` or
   * `sticky` one is ever against that edge, so a `static` one is left alone.
   * @default true
   */
  safeArea?: boolean;
  /** Passing it makes the row a real button. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  /**
   * Anything the middle needs that `title` and `description` cannot say — a
   * marquee, a pair of small readouts, a live counter. Rendered under them, in
   * the same centred column.
   */
  children?: React.ReactNode;
}

/**
 * The three weights, said the way a *control* says them — the surface takes the
 * tint, as on Button and Chip, because a Pill is the thing being coloured rather
 * than a sheet holding somebody else's content.
 */
const restClasses: Record<NonNullable<NebaStyleProps['variant']>, string> = {
  solid:
    surfaceClasses +
    ' text-(--n-on-solid) bg-(--n-fill) ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-solid)]',
  outline:
    surfaceClasses +
    ' border text-(--n-on-tint) bg-(--n-panel) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)]',
  // Where a reader asked for reduced transparency the blur is gone, and a
  // wash of ten per cent over busy content is no ground to read on, so there
  // the wash is laid over the page's surface instead. Under the media query
  // only: as a layer of its own the wash composites a shade differently, and
  // without the preference the pill must stay what it was.
  text:
    `${surfaceClasses} text-(--n-on-tint) bg-(--n-soft) ` +
    '[@media(prefers-reduced-transparency:reduce)]:bg-(--neba-backing) ' +
    '[@media(prefers-reduced-transparency:reduce)]:[background-image:var(--neba-grain),var(--neba-sheen),linear-gradient(var(--n-soft),var(--n-soft))] ' +
    '[@media(prefers-reduced-transparency:reduce)]:[background-blend-mode:overlay,normal,normal]'
};

/**
 * What the pressable middle does under the pointer and the press, laid over
 * the shell's own plate.
 *
 * On the button and not on the shell: on the shell, pressing a control in
 * `endIcon` or inside the open `details` pressed the whole Pill, and the light
 * washed across the details as if they were part of the button. A `text`
 * pill's button adds the wash its shell already has, which is the step up the
 * shell used to take for itself.
 */
const hoverClasses: Record<NonNullable<NebaStyleProps['variant']>, string> = {
  solid: 'hover:bg-(--n-fill-hover) active:bg-(--n-fill-active)',
  outline: 'hover:bg-(--n-panel-hover) active:bg-(--n-panel-press)',
  text: 'hover:bg-(--n-soft) active:bg-(--n-soft-hover)'
};

/**
 * The row's floor, as a minimum rather than as a height.
 *
 * The numbers are `controlHeightClasses`' — a collapsed pill lines up with a
 * Button of the same `size` beside it — but a pill carrying a description is
 * two lines tall and a fixed height would clip the second.
 */
const rowMinHeightClasses: Record<NebaSize, string> = {
  xs: 'min-h-5.5',
  sm: 'min-h-6.5',
  md: 'min-h-8',
  lg: 'min-h-10',
  xl: 'min-h-12'
};

/**
 * Exactly half the row's minimum height at every step — 22, 26, 32, 40 and 48px
 * — so a collapsed pill is a true stadium.
 *
 * Written as a length rather than as `rounded-full`, and the difference only
 * shows once the pill grows: `rounded-full` on a box that has taken a second
 * line, or opened its `details`, is a corner half its new height, and a corner
 * that big eats the first two words of every line. Pinning the radius to the
 * *row* is what lets the lozenge grow into a rounded rectangle with the same
 * corner it always had, which is the morph this shape is borrowed from.
 */
const pillRadiusClasses: Record<NebaSize, string> = {
  xs: 'rounded-[0.6875rem]',
  sm: 'rounded-[0.8125rem]',
  md: 'rounded-[1rem]',
  lg: 'rounded-[1.25rem]',
  xl: 'rounded-[1.5rem]'
};

/**
 * The air either side of the middle, and the thing that makes this shape read
 * as the lozenge it is borrowed from rather than as a wide Chip.
 *
 * Roughly double the control padding at every step. The leading glyph and the
 * trailing slot are the pill's furniture; what it is *about* is the column
 * between them, and giving that column noticeably more room than either
 * neighbour is what puts the eye there first. `density` halves it, exactly as
 * it does everywhere else.
 */
const centerPaddingClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'px-3', sm: 'px-4', md: 'px-5', lg: 'px-6', xl: 'px-8' },
  compact: { xs: 'px-1.5', sm: 'px-2', md: 'px-2.5', lg: 'px-3', xl: 'px-4' }
};

/**
 * The leading box: a square the size of a standalone glyph, clipped round.
 *
 * `iconSizeClasses` rather than a ladder of its own, because that table already
 * answers the same question — how big is a glyph that is not riding on a label —
 * and the leading slot of a Pill is exactly that.
 */
const mediaClasses =
  'flex shrink-0 items-center justify-center overflow-hidden rounded-full [&_img]:size-full [&_img]:object-cover';

/** Where a pinned pill hangs, and how far in from the edge. */
const positionClasses: Record<NebaPosition, Record<'top' | 'bottom', string>> = {
  static: { top: '', bottom: '' },
  sticky: { top: 'sticky top-3 z-20', bottom: 'sticky bottom-3 z-20' },
  fixed: {
    // Centred by stretching the box across the viewport and letting `mx-auto`
    // shrink it back, not by translating it half its own width. The house rule
    // against transforming a surface holds here too, and `auto` margins are
    // direction-agnostic, so the lozenge stays centred under RTL.
    top: 'fixed inset-x-0 top-3 z-30 mx-auto w-fit',
    bottom: 'fixed inset-x-0 bottom-3 z-30 mx-auto w-fit'
  }
};

/**
 * The same, with the screen's inset added to the distance from the edge, and a
 * fixed lozenge centred between the side insets, so a wide one stops short of
 * a notch on a phone turned on its side.
 */
const safePositionClasses: Record<NebaPosition, Record<'top' | 'bottom', string>> = {
  static: { top: '', bottom: '' },
  sticky: {
    top: 'sticky top-[calc(0.75rem_+_env(safe-area-inset-top))] z-20',
    bottom: 'sticky bottom-[calc(0.75rem_+_env(safe-area-inset-bottom))] z-20'
  },
  fixed: {
    top: 'fixed right-[env(safe-area-inset-right)] left-[env(safe-area-inset-left)] top-[calc(0.75rem_+_env(safe-area-inset-top))] z-30 mx-auto w-fit',
    bottom:
      'fixed right-[env(safe-area-inset-right)] left-[env(safe-area-inset-left)] bottom-[calc(0.75rem_+_env(safe-area-inset-bottom))] z-30 mx-auto w-fit'
  }
};

/**
 * A floating lozenge holding a small amount of live information.
 *
 * The shape is a stadium, which the house radius rule otherwise forbids: every
 * control is held just short of the 50% that would make it a pill, because the
 * flat run along its top and bottom edge is what still reads as a sheet with the
 * corners cut off it. A Pill is the exception the rule is drawn against, and the
 * exception works for the same reason the rule does — this is not a sheet lying
 * on the page. It is an object hovering over it, and an object hovering over the
 * page should not look like it was cut from the same material.
 *
 * `details` is revealed by animating a measured height, exactly as an Accordion
 * panel is: nothing is transformed and no text is resampled, the pill is simply
 * a window that opens. The measurement is a `ResizeObserver` rather than a
 * hardcoded height, so a details area whose content changes — which is what live
 * information does — grows with it.
 */
export const Pill = React.forwardRef<HTMLDivElement, PillProps>(function Pill(rawProps, ref) {
  const {
    variant = 'solid',
    size = 'md',
    color = 'secondary',
    density = 'default',
    elevation = 2,
    startIcon,
    endIcon,
    title,
    description,
    details,
    expanded = false,
    position = 'static',
    side = 'top',
    safeArea = true,
    className,
    style,
    children,
    onClick,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'density', 'variant']);

  const detailsRef = React.useRef<HTMLDivElement>(null);
  const detailsId = React.useId();
  // `null` until measured, which draws an expanded pill open at its own height
  // from the first frame — and on the server — instead of at 0 and then animating
  // open after mount, pushing everything under it down.
  const [detailsHeight, setDetailsHeight] = React.useState<number | null>(null);
  // Keyed on whether there are details rather than on the details themselves:
  // inline JSX is a new object on every render of the parent, and each one
  // re-subscribed and forced a layout to read a height the observer below
  // already follows.
  const hasDetails = hasContent(details);

  useLayoutEffectOnClient(() => {
    const element = detailsRef.current;
    if (!element) {
      return;
    }

    setDetailsHeight(element.scrollHeight);

    return observeResize(element, () => setDetailsHeight(element.scrollHeight));
  }, [hasDetails]);

  const interactive = Boolean(onClick);
  const padX = paddingXClasses[density][size];

  const row = (
    <>
      {hasContent(startIcon) ? (
        <span className={`${mediaClasses} ${iconSizeClasses[size]}`}>{startIcon}</span>
      ) : null}

      {/* The middle. Centred in its own column rather than run on from the
          glyph, and padded well clear of both neighbours — the pill is a frame
          and this is what is in it. */}
      {hasContent(title) || hasContent(description) || hasContent(children) ? (
        <span
          className={
            'flex min-w-0 flex-1 flex-col items-center justify-center text-center ' +
            centerPaddingClasses[density][size]
          }
        >
          {hasContent(title) ? <span className="max-w-full truncate">{title}</span> : null}
          {hasContent(description) ? (
            /*
              The *same* ink as the title, one step smaller and one weight
              lighter — not dimmed. `--n-on-solid` on `--n-fill` is 4.6-4.8:1 at
              full strength, the fill's lightness pinned so that white text just
              clears 4.5:1, so on a `solid` pill there is no room to take
              anything away: the `currentColor` at 72% this used to be read at
              3.2:1. Size and weight carry the step instead, on every variant.
            */
            <span className={`max-w-full truncate font-normal ${metaTextClasses[size]}`}>
              {description}
            </span>
          ) : null}
          {children}
        </span>
      ) : null}
    </>
  );

  return (
    <div
      ref={ref}
      className={cx(
        'inline-flex max-w-full flex-col overflow-hidden align-middle',
        pillRadiusClasses[size],
        'font-medium whitespace-nowrap select-none',
        controlTextClasses[size],
        restClasses[variant],
        transitionClasses,
        pressTransitionClasses,
        iconClasses,
        (safeArea ? safePositionClasses : positionClasses)[position][side],
        className ?? ''
      )}
      style={{ ...controlSlots(color, elevation, variant), ...style }}
      {...props}
    >
      <div
        className={
          // `min-h` rather than a fixed height: one line keeps the stadium the
          // radius ladder is cut for, and a title with a description under it
          // grows into a rounded rectangle instead of being clipped. `py-1`
          // costs nothing in the one-line case — the minimum is taller than the
          // line plus the padding — and is what keeps two lines off the edges.
          'flex shrink-0 items-center py-1 ' +
          rowMinHeightClasses[size] +
          ' ' +
          gapClasses[size] +
          ' ' +
          // With a pressable middle the padding belongs to the button, so its hit
          // area covers the whole row rather than just the words.
          (interactive ? 'ps-0' : padX) +
          ' ' +
          (hasContent(endIcon) ? 'pe-1' : interactive ? 'pe-0' : '')
        }
      >
        {interactive ? (
          // A real `<button>` inside the shell rather than a handler on the
          // shell itself, and `endIcon` deliberately outside it — the same shape
          // Chip uses, and for the same two reasons: a `<div>` carrying a click
          // handler is invisible to a keyboard, and a `<button>` holding the
          // close button somebody put in `endIcon` is markup the browser
          // rewrites on parse.
          <button
            type="button"
            className={
              'relative flex min-w-0 flex-1 cursor-pointer items-center justify-center self-stretch ' +
              // The lozenge's own radius and a ring drawn inside the edge: the
              // shell clips, and a ring two pixels outside the button was cut
              // off at the start of the row and at every corner.
              pillRadiusClasses[size] +
              ' ' +
              gapClasses[size] +
              ' ' +
              padX +
              ' ' +
              insetRingClasses +
              // The light and the press, on the one part a press presses.
              ' neba-glow ' +
              hoverClasses[variant] +
              ' ' +
              transitionClasses +
              ' ' +
              pressTransitionClasses
            }
            // It writes the two slots `neba-glow` reads, or the spotlight sat in
            // the middle of the button and stayed there.
            onPointerMove={trackPointer(undefined, true)}
            // With details to reveal, pressing the pill is what reveals them — so
            // the button says whether they are showing and which panel they are.
            aria-expanded={hasDetails ? expanded : undefined}
            aria-controls={hasDetails ? detailsId : undefined}
            onClick={onClick}
          >
            {row}
          </button>
        ) : (
          row
        )}

        {hasContent(endIcon) ? (
          <span className="flex h-[1lh] shrink-0 items-center">{endIcon}</span>
        ) : null}
      </div>

      {hasDetails ? (
        <div
          id={detailsId}
          className={
            'overflow-hidden ' +
            '[transition:height_var(--neba-duration)_var(--neba-ease)] ' +
            'motion-reduce:[transition-duration:0ms]'
          }
          style={{ height: expanded ? (detailsHeight ?? 'auto') : 0 }}
          // `inert` rather than `aria-hidden`: a collapsed panel is a zero-height
          // box that its content is still perfectly focusable inside, and
          // `aria-hidden` alone would leave a keyboard reader tabbing into
          // something their screen reader has been told does not exist.
          inert={inertValue(!expanded)}
        >
          <div
            ref={detailsRef}
            className={`whitespace-normal ${padX} pb-2 ${sheetBodyClasses[size]}`}
          >
            {details}
          </div>
        </div>
      ) : null}
    </div>
  );
});
