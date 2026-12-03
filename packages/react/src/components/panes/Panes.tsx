'use client';

import * as React from 'react';
import { useMergedRef } from '../../internal/refs.js';
import { beginPointerDrag, drawnScale } from '../../internal/drag.js';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { observeResize } from '../../internal/observe.js';
import {
  cx,
  dragPressClasses,
  lengthUnit,
  toPixels,
  transitionClasses
} from '../../internal/styles.js';
import type { NebaColor, NebaOrientation, NebaSize } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { panesMessages, useMessages } from '../../internal/i18n.js';

/**
 * A pane's share of the split, as a percentage of the container or as a CSS
 * length.
 *
 * A bare number is a percentage — that is what a split is usually described in,
 * and a percentage keeps its meaning when the window changes size. A string is
 * an absolute length (`'240px'`, `'15rem'`, `'20%'`), which is what a sidebar
 * with a minimum actually needs: "at least 200 pixels" does not survive being
 * written down as a percentage of a width nobody knows yet.
 */
export type PaneSize = number | string;

/** What a Pane is told by the Panes around it. */
interface PaneContextValue {
  /** The `flex` this pane is drawn with, which is where its size is written. */
  flex: string;
}

/** A pane with no split around it takes an even share of whatever holds it. */
const EVEN_SHARE = '1 1 0%';

const PaneContext = React.createContext<PaneContextValue>({ flex: EVEN_SHARE });

export interface PanesProps extends Omit<React.ComponentPropsWithoutRef<'div'>, 'color'> {
  /**
   * Which way the panes run. `horizontal` puts them side by side with upright
   * handles between them; `vertical` stacks them.
   * @default 'horizontal'
   */
  orientation?: NebaOrientation;
  /**
   * Whether the handles between the panes can be dragged. Turn it off for a
   * split that is a layout rather than a control.
   * @default true
   */
  resizable?: boolean;
  /** The colour family the handles light up in. @default 'primary' */
  color?: NebaColor;
  /** How thick a handle is, and how far it reaches. @default 'md' */
  size?: NebaSize;
  /** Fires with every pane's share, in percent, while a handle is dragged. */
  onResize?: (sizes: number[]) => void;
  /** Fires once, with the same shape, when the handle is let go. */
  onResizeEnd?: (sizes: number[]) => void;
  /**
   * Names each handle. A string names them all; a function is handed the
   * handle's index, from 0, for a split of more than two panes where each handle
   * wants a name of its own. Defaults to the `locale`'s words for resizing panes.
   */
  handleLabel?: string | ((index: number) => string);
  /**
   * Which language the handle's default name is in — a BCP 47 tag such as `ko`,
   * `pt-BR` or `zh-Hant`.
   */
  locale?: string;
  /** The Panes. Anything that is not a Pane is still laid out, but has no size. */
  children?: React.ReactNode;
}

export interface PaneProps extends Omit<React.ComponentPropsWithoutRef<'div'>, 'color'> {
  /**
   * The share this pane starts with. Panes with no `defaultSize` split whatever
   * is left over equally.
   */
  defaultSize?: PaneSize;
  /** How small it may be dragged. @default 0 */
  minSize?: PaneSize;
  /** How large it may be dragged. Unbounded when left out. */
  maxSize?: PaneSize;
  /** What is inside the pane. */
  children?: React.ReactNode;
}

/**
 * The width of a handle, and the width of the target the pointer has to hit.
 *
 * A visible line one pixel wide is a target one pixel wide, which is not a
 * target. So the handle is a track several pixels across with the hairline drawn
 * down the middle of it — the same split a scrollbar makes between what is drawn
 * and what can be grabbed.
 */
const handleTrackClasses: Record<NebaSize, string> = {
  xs: 'basis-1',
  sm: 'basis-1.5',
  md: 'basis-2',
  lg: 'basis-2.5',
  xl: 'basis-3'
};

/** The same numbers, as the total the panes have to give up to the handles. */
const handleTrackValues: Record<NebaSize, number> = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12
};

/** How far one arrow key press moves a handle. */
const KEYBOARD_STEP = 16;

/**
 * A CSS length, in pixels.
 *
 * Only the four units a split is ever written in are accepted; anything else
 * resolves to `undefined`, which every caller here reads as "no constraint"
 * rather than as zero. A bad string should leave a pane unbounded, not pin it
 * shut.
 */
function paneSize(
  value: PaneSize | undefined,
  extent: number,
  root: Element | null
): number | undefined {
  if (value === undefined || value === null) return undefined;
  // A bare number is a percentage here rather than pixels: that is what a split
  // is usually described in, and it keeps its meaning when the window changes.
  if (typeof value === 'number') return (extent * value) / 100;

  return toPixels(value, { percentOf: extent, relativeTo: root });
}

/** Every pane's share of the space, summing to 1. */
function initialFractions(
  constraints: PaneProps[],
  extent: number,
  root: Element | null
): number[] {
  const sizes = constraints.map((pane) => paneSize(pane.defaultSize, extent, root));
  const named = sizes.reduce<number>((total, size) => total + (size ?? 0), 0);
  const unnamed = sizes.filter((size) => size === undefined).length;
  // Whatever is left after the named panes, split evenly. Negative when the
  // caller asked for more than there is, which the clamp below turns into zero.
  const share = unnamed > 0 ? Math.max(0, extent - named) / unnamed : 0;

  const resolved = sizes.map((size) => Math.max(0, size ?? share));
  const total = resolved.reduce((sum, size) => sum + size, 0);

  if (total <= 0) return resolved.map(() => 1 / Math.max(1, resolved.length));

  return resolved.map((size) => size / total);
}

/** A share of the split as a `flex-basis`, once the handles have been paid for. */
function shareBasis(fraction: number, gutter: number): string {
  return `calc((100% - ${gutter}px) * ${fraction.toFixed(6)})`;
}

/**
 * Whether a size is a length rather than a share: `'240px'` or `'15rem'`, whose
 * share of the split depends on how big the split turns out to be. A number
 * and a percentage are the same share at every size, and a string that is no
 * length at all is no size, which is how the measurement reads it as well.
 *
 * Asked during render, so it only reads the unit: converting a `rem` to know
 * that it is one read the root's font size off the page on every render.
 */
function isLength(value: PaneSize | undefined): value is string {
  if (typeof value !== 'string') return false;

  const unit = lengthUnit(value);

  return unit !== undefined && unit !== '%';
}

/**
 * The `flex` of a pane in a split that has a length in it and has not measured
 * itself yet, which on a server and in the first client render is always.
 *
 * A pane with a size is drawn at that size and the panes without one share what
 * is left evenly. That is exactly what the measurement then makes of it whenever
 * the sizes fit, and when they do not, shrinking each sized pane in proportion
 * to its size is what the measurement does too. So the server's HTML is already
 * the split it settles into, rather than an even one that jumps.
 */
function unmeasuredFlex(value: PaneSize | undefined, gutter: number): string {
  if (isLength(value)) return `0 1 ${value}`;

  const share =
    typeof value === 'number'
      ? value / 100
      : typeof value === 'string'
        ? toPixels(value, { percentOf: 1 })
        : undefined;

  return share === undefined ? EVEN_SHARE : `0 1 ${shareBasis(Math.max(0, share), gutter)}`;
}

/**
 * A set of panes with draggable handles between them.
 *
 * The panes are sized in **fractions**, written out as
 * `flex-basis: calc((100% - gutters) * fraction)`. That is the one decision the
 * rest of this file follows from: a split described in percentages survives the
 * window being resized without a single line of JavaScript running, so the
 * component measures itself only twice — once on mount, to turn a `'240px'`
 * default into a fraction, and once at the start of each drag, to know what a
 * pixel of pointer movement is worth.
 *
 * The handles are interleaved here rather than written by the caller, so the
 * children of a Panes are just panes. That does mean the direct children have to
 * *be* Panes: the constraints are read off their props, and a Pane wrapped in
 * something else is a pane with no minimum.
 */
export const Panes = React.forwardRef<HTMLDivElement, PanesProps>(function Panes(rawProps, ref) {
  const {
    orientation = 'horizontal',
    resizable = true,
    color = 'primary',
    size = 'md',
    onResize,
    onResizeEnd,
    handleLabel,
    locale,
    className,
    style,
    children,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'locale']);

  const items = React.Children.toArray(children).filter(
    React.isValidElement
  ) as React.ReactElement<PaneProps>[];
  const count = items.length;

  const messages = useMessages(panesMessages, locale);
  // A handle says which two panes it resizes, so each pane needs an id; one a
  // caller gave is kept.
  const baseId = React.useId();
  const paneId = (index: number) => items[index]?.props.id ?? `${baseId}-pane-${index}`;

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const setRootRef = useMergedRef(rootRef, ref);

  // The constraints are read during render and used inside pointer handlers that
  // outlive it, so they go through a ref rather than through the closure.
  const constraints = items.map((item) => item.props);
  const constraintsRef = React.useRef<PaneProps[]>([]);
  constraintsRef.current = constraints;

  const horizontal = orientation === 'horizontal';
  const gutter = handleTrackValues[size] * Math.max(0, count - 1);

  const [stored, setFractions] = React.useState<number[] | null>(null);
  // A pane added or removed leaves the stored split a render behind the children
  // — the effect below re-splits, but the render in between would be reading a
  // share off the end of the list. Until the two agree, the split is drawn from
  // the panes' own sizes as though it had never been measured.
  const measured = stored && stored.length === count ? stored : null;
  // A split written only in shares — numbers, percentages, and panes with no
  // size, which take what is left — is the same split at every size, so it is
  // worked out here without measuring anything, against a stand-in of 100, and
  // comes out as the very fractions the measurement will. Only a length has to
  // wait for the split to know how big it is.
  const fractions =
    measured ??
    (constraints.some((pane) => isLength(pane.defaultSize))
      ? null
      : initialFractions(constraints, 100, null));
  /*
   * Read when a drag starts, which is a pointer event and never a render.
   * Written in an effect for the reason `useShortcut` states: a ref written
   * while rendering is a ref that lies if React throws that render away.
   */
  const fractionsRef = React.useRef<number[] | null>(null);

  React.useEffect(() => {
    fractionsRef.current = fractions;
  });

  /*
   * One measurement, for one purpose: turning a `defaultSize` written as a
   * length into a fraction. It is an observer rather than a single read because
   * a Panes inside a closed Accordion or an unselected Tab is zero wide when it
   * mounts, and dividing by that would put every pane at nothing.
   *
   * A layout effect, so a split that is rendered in the browser has its
   * fractions before it is first painted. The CSS it is drawn with until then
   * already puts the panes where the fractions will, so on a page the server
   * rendered nothing moves either.
   */
  useLayoutEffectOnClient(() => {
    const root = rootRef.current;
    if (!root) return;

    const measure = () => {
      // The layout box rather than the drawn one: a length is resolved in layout
      // pixels, and inside a scaled ancestor the two are not the same size.
      const extent = (horizontal ? root.offsetWidth : root.offsetHeight) - gutter;
      if (extent <= 0) return;

      setFractions((previous) =>
        previous && previous.length === count
          ? previous
          : initialFractions(constraintsRef.current, extent, root)
      );
    };

    measure();

    return observeResize(root, measure);
  }, [count, horizontal, gutter]);

  /**
   * Everything a drag needs to know, measured at the moment it starts.
   *
   * A drag only ever moves the boundary between two panes, so their total is
   * fixed and one pane's floor is the other's ceiling. Folding all four bounds
   * into a single range on the first of the pair is what keeps every move to one
   * clamp and one division.
   */
  function grip(index: number) {
    const root = rootRef.current;
    const current = fractionsRef.current;
    if (!resizable || !root || !current || current[index + 1] === undefined) return null;

    const extent = (horizontal ? root.offsetWidth : root.offsetHeight) - gutter;
    if (extent <= 0) return null;

    const before = constraintsRef.current[index];
    const after = constraintsRef.current[index + 1];
    const start = current[index] * extent;
    const pair = start + current[index + 1] * extent;

    const lower = Math.max(
      paneSize(before?.minSize, extent, root) ?? 0,
      pair - (paneSize(after?.maxSize, extent, root) ?? pair)
    );
    const upper = Math.min(
      paneSize(before?.maxSize, extent, root) ?? pair,
      pair - (paneSize(after?.minSize, extent, root) ?? 0)
    );

    if (upper < lower) return null;

    return {
      root,
      current,
      extent,
      start,
      pair,
      resize(delta: number) {
        const sized = Math.min(upper, Math.max(lower, start + delta));
        const next = [...current];
        next[index] = sized / extent;
        next[index + 1] = (pair - sized) / extent;

        setFractions(next);
        onResize?.(next.map((fraction) => fraction * 100));

        return next;
      }
    };
  }

  /**
   * How to take a drag in flight apart, held for as long as one is running.
   *
   * A drag is torn down by the `pointerup` that ends it, and that event never
   * arrives if the Panes goes away first — a route change, a closed Accordion, a
   * pane list that shrank. What is left behind is not only two listeners on a
   * detached node: the drag takes the whole document's text selection away while
   * it runs, and nothing else ever puts it back.
   */
  const teardownRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => () => teardownRef.current?.(), []);

  function beginDrag(index: number, event: React.PointerEvent<HTMLDivElement>) {
    const held = grip(index);
    if (!held) return;

    const handle = event.currentTarget;
    const origin = horizontal ? event.clientX : event.clientY;
    // Positive is always "toward the end", so a drag under RTL moves the
    // boundary the way the pointer went rather than the way the axis is numbered.
    const towardsEnd = horizontal && getComputedStyle(held.root).direction === 'rtl' ? -1 : 1;
    // The pointer moves in screen pixels and the split is measured in its own.
    const scale = drawnScale(held.root)[horizontal ? 'x' : 'y'];

    let latest = held.current;

    teardownRef.current = beginPointerDrag({
      target: handle,
      pointerId: event.pointerId,
      onMove: (moveEvent) => {
        const position = horizontal ? moveEvent.clientX : moveEvent.clientY;

        latest = held.resize(((position - origin) / scale) * towardsEnd);
      },
      onEnd: () => {
        teardownRef.current = null;
        onResizeEnd?.(latest.map((fraction) => fraction * 100));
      }
    });
  }

  function nudge(index: number, pixels: number) {
    const held = grip(index);
    if (!held) return;

    const next = held.resize(pixels);
    // A key press is a whole gesture on its own — there is no "let go" to wait
    // for, so the settled callback fires with it.
    onResizeEnd?.(next.map((fraction) => fraction * 100));
  }

  const handleClassNames = cx(
    'group/handle relative z-1 flex shrink-0 grow-0 items-center justify-center',
    handleTrackClasses[size],
    transitionClasses,
    // No `[outline:none]` beside it: the house transition already declares the
    // ring at rest for the colour to travel from, and two `outline` shorthands
    // of equal specificity are decided by the order Tailwind generated them in
    // rather than by intent. Inside the edge, because the handle runs the full
    // length of the panes, and a Pane around nested panes clips its content.
    'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-[-2px]',
    resizable
      ? cx(
          horizontal ? 'cursor-col-resize' : 'cursor-row-resize',
          // Grabbed across 24px however thin the track is drawn.
          'neba-hit',
          // Or a finger moving across the handle starts a scroll, and the
          // browser cancels the pointer a few pixels into the drag.
          'touch-none',
          'hover:bg-(--n-soft) data-[dragging]:bg-(--n-soft)',
          dragPressClasses
        )
      : ''
  );

  return (
    <div
      ref={setRootRef}
      className={cx(
        'flex h-full w-full',
        horizontal ? 'flex-row' : 'flex-col',
        // A flex item refuses to go below its content's intrinsic size unless it
        // is told to, which is what turns a pane holding a long line into a pane
        // that cannot be dragged narrower.
        'min-h-0 min-w-0',
        className
      )}
      // Three slots rather than the whole `surfaceSlots` set: a Panes draws no
      // sheet, so the family only ever shows up in the handle's hairline, the
      // tint under a hovered handle and the focus ring.
      style={
        {
          '--n-accent': `var(--neba-${color}-accent)`,
          '--n-soft': `var(--neba-${color}-soft)`,
          '--n-ring': `var(--neba-${color}-ring)`,
          ...style
        } as React.CSSProperties
      }
      {...props}
    >
      {items.map((item, index) => (
        <React.Fragment key={item.key ?? index}>
          {index > 0 ? (
            <div
              role="separator"
              aria-label={
                typeof handleLabel === 'function'
                  ? handleLabel(index - 1)
                  : (handleLabel ?? messages.handle)
              }
              aria-controls={`${paneId(index - 1)} ${paneId(index)}`}
              aria-orientation={horizontal ? 'vertical' : 'horizontal'}
              aria-valuenow={fractions ? Math.round(fractions[index - 1] * 100) : undefined}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-disabled={!resizable || undefined}
              tabIndex={resizable ? 0 : -1}
              className={handleClassNames}
              // No `preventDefault` and no explicit focus: the browser focuses
              // the handle on a press by itself, and it knows that a press is
              // not a keystroke — which is what keeps the focus ring off a
              // handle somebody merely dragged. `beginDrag` takes the page's
              // text selection away for the length of the drag instead.
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                beginDrag(index - 1, event);
              }}
              onKeyDown={(event) => {
                // Under RTL the panes run right to left, so the boundary moves
                // towards the end on the left arrow, as a drag already does.
                const rtl = horizontal && getComputedStyle(event.currentTarget).direction === 'rtl';
                const back = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
                const forward = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
                if (event.key !== back && event.key !== forward) return;
                event.preventDefault();
                nudge(index - 1, event.key === forward ? KEYBOARD_STEP : -KEYBOARD_STEP);
              }}
            >
              {/*
                The hairline, drawn down the middle of the track. It changes
                colour and nothing else — the track it sits in has a fixed width,
                so nothing either side of it moves when the pointer arrives.
              */}
              <span
                aria-hidden="true"
                className={cx(
                  'pointer-events-none bg-(--neba-border)',
                  transitionClasses,
                  horizontal ? 'h-full w-px' : 'h-px w-full',
                  resizable
                    ? 'group-hover/handle:bg-(--n-accent) group-focus-visible/handle:bg-(--n-accent) group-data-[dragging]/handle:bg-(--n-accent) ' +
                        // Lit on the frame of the press, as the track is.
                        'group-active/handle:[transition-duration:0ms] group-data-[dragging]/handle:[transition-duration:0ms]'
                    : ''
                )}
              />
            </div>
          ) : null}

          <PaneContext.Provider
            value={{
              flex: fractions
                ? `0 0 ${shareBasis(fractions[index], gutter)}`
                : unmeasuredFlex(item.props.defaultSize, gutter)
            }}
          >
            {item.props.id === undefined ? React.cloneElement(item, { id: paneId(index) }) : item}
          </PaneContext.Provider>
        </React.Fragment>
      ))}
    </div>
  );
});

/**
 * One region of a split.
 *
 * It carries no surface of its own on purpose: a Panes is layout, and the moment
 * a pane drew a sheet it would stop being usable as the thing a Card, a Table or
 * an editor is put inside. Put a Box or a Card in it when a surface is wanted.
 *
 * `defaultSize`, `minSize` and `maxSize` are read by the Panes around it rather
 * than used here — a pane cannot know what "half" is, only the split can.
 */
export const Pane = React.forwardRef<HTMLDivElement, PaneProps>(function Pane(
  // The three sizing props are named here only so they are taken out of the
  // rest, which is spread onto a `<div>` — `defaultSize` on a div is an
  // attribute React does not know and would hand straight to the DOM.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  { defaultSize, minSize, maxSize, className, style, children, ...props },
  ref
) {
  const { flex } = React.useContext(PaneContext);

  return (
    <div
      ref={ref}
      className={cx('relative min-h-0 min-w-0 overflow-auto', className)}
      // Sized from the first render, the server's included: the Panes around it
      // writes a `defaultSize` straight into CSS until it has measured itself.
      style={{ flex, ...style }}
      {...props}
    >
      {children}
    </div>
  );
});
