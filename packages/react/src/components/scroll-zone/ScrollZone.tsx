'use client';

import * as React from 'react';
import { useMergedRef } from '../../internal/refs.js';
import { IconButton } from '../icon-button/IconButton.js';
import { drawnScale } from '../../internal/drag.js';
import { spacingValue } from '../../internal/grid.js';
import { scrollMessages, useMessages } from '../../internal/i18n.js';
import { ChevronIcon } from '../../internal/icons.js';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { queryMatches, reducedMotionQuery } from '../../internal/media.js';
import { observeResize } from '../../internal/observe.js';
import { cx } from '../../internal/styles.js';
import { bindAxisWheelWhileOverflowing } from '../../internal/wheel.js';
import type { AxisWheelBinding } from '../../internal/wheel.js';
import type { NebaOrientation, NebaSize, NebaStyleProps } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

/**
 * When the scroll buttons are drawn.
 *
 * - `auto` — neither of them while everything fits, and at an end whichever
 *   costs less: an `overlay` button with nowhere to go is not drawn at all, an
 *   `inline` one is drawn `disabled`. The default. A control that cannot do
 *   anything is worse than no control — but an inline lane is held open either
 *   way, and an empty one is not one control fewer, it is the same width
 *   reading as stray padding. A row that does not overflow is not a scroller.
 * - `always` — both, from the first paint, with the one that has nowhere to go
 *   `disabled` rather than gone. What a row whose content arrives later wants,
 *   since the buttons do not appear under the pointer half a second in.
 * - `none` — none at all. Dragging, the arrow keys and whatever the pointer can
 *   already swipe with are still there; this is the strip that scrolls the way
 *   a phone scrolls.
 */
export type ScrollZoneButtons = 'auto' | 'always' | 'none';

/**
 * What pressing a scroll button does.
 *
 * - `item` — moves to the next child along, `step` of them at a time. The
 *   default, and the only one that lands on something rather than between two
 *   things.
 * - `page` — moves by everything currently on screen, the way Page Down does.
 * - `hold` — scrolls for as long as the button is held, at `speed` pixels a
 *   second. A press too short to be a hold falls back to one `item`, so the
 *   button is never dead to a quick tap.
 */
export type ScrollZoneMode = 'item' | 'page' | 'hold';

/**
 * Where the scroll buttons sit, which is also where the strip ends.
 *
 * - `inline` — beside the strip, in the layout. The default. The scroller stops
 *   where the button starts, so an item is *cut off* at the button's edge
 *   rather than sliding beneath it: nothing is ever half-hidden behind a
 *   control, and the button is legible over the page rather than over whatever
 *   it landed on.
 * - `overlay` — over the ends of the strip, which keeps every pixel of the box
 *   for content and lets an item pass under a button. What a shelf of pictures
 *   wants, where the thing under the button is a picture that carries on.
 *
 * The lane an `inline` button sits in is kept even while that button has
 * nowhere to go, or the strip would resize under the pointer every time it
 * reached an end. That is also what decides what `buttons="auto"` does at an
 * end: the lane is paid for either way, so the button stays there and is
 * `disabled`, while an `overlay` one — whose absence is free — is removed.
 */
export type ScrollZoneButtonPlacement = 'inline' | 'overlay';

export interface ScrollZoneProps
  extends NebaStyleProps, Omit<React.ComponentPropsWithoutRef<'div'>, 'color'> {
  /**
   * Which way the children run, and therefore which way the zone scrolls.
   * @default 'horizontal'
   */
  orientation?: NebaOrientation;
  /**
   * How many rows a horizontal zone lays its children out in before it starts a
   * new column — and how many columns a vertical one uses. `2` is the shelf
   * that holds twice as much in the same width.
   * @default 1
   */
  lines?: number;
  /**
   * The gap between children, on Tailwind's spacing scale: `2` is `0.5rem`, the
   * same step `gap-2` is. The same ladder GridContainer's own `spacing` is on.
   * @default 2
   */
  spacing?: number;
  /** When the scroll buttons are drawn. @default 'auto' */
  buttons?: ScrollZoneButtons;
  /**
   * Whether the buttons sit beside the strip or over it. `overlay` is what to
   * reach for when the thing under a button is content that carries on rather
   * than something to be read whole.
   * @default 'inline'
   */
  buttonPlacement?: ScrollZoneButtonPlacement;
  /** What pressing one does. @default 'item' */
  mode?: ScrollZoneMode;
  /** How many children one press moves, in `item` mode. @default 1 */
  step?: number;
  /** How fast a held button scrolls, in pixels a second. @default 900 */
  speed?: number;
  /**
   * Snaps the nearest child to the leading edge when the scrolling stops —
   * dragging and the wheel included, not only the buttons.
   * @default false
   */
  snap?: boolean;
  /**
   * Lets a mouse or a pen drag the strip along, the way a finger already does.
   * Touch is left to the browser, whose own scrolling is better than anything a
   * handler can imitate: momentum, rubber-banding and the scrollbar all come
   * with it.
   * @default true
   */
  drag?: boolean;
  /**
   * Turns a wheel rolled over the strip into travel along it — the one axis a
   * mouse has, on a strip that does not run along it. Off by default, because a
   * wheel taken from the page is the page's: a reader who meant to scroll past
   * the shelf is held by it instead, and this strip has buttons for the pointer
   * that has no other way along.
   *
   * What it takes it keeps, at the ends as well, so a flick that runs out of
   * strip does not become a jump down the article. The pointer leaving the
   * strip is what gives the page its wheel back. A trackpad swiping sideways is
   * left alone — that already scrolls the strip, and answering it here would
   * move twice as far as it was asked to — and a vertical zone ignores the prop,
   * the wheel already pointing the way it runs.
   * @default false
   */
  wheel?: boolean;
  /** Shows the native scrollbar. @default false */
  scrollbar?: boolean;
  /**
   * Which language the buttons name themselves in — a BCP 47 tag such as `ko`,
   * `pt-BR` or `zh-Hant`. Unsupported tags fall back to English.
   */
  locale?: string;
  /** What the scrollable region is called — "Categories", "Recent files". */
  label?: string;
  /** Overrides the buttons' own names. */
  previousLabel?: string;
  nextLabel?: string;
  /**
   * A ref to the box that scrolls. `ref` is the root, which also holds the
   * buttons, so this is the one to read or restore a scroll position through.
   */
  scrollerRef?: React.Ref<HTMLDivElement>;
  /**
   * Called when the strip scrolls. It is the scrolling box's event rather than
   * the root's, because a scroll does not bubble.
   */
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  /** What is being laid out. Every top-level child is one item of the strip. */
  children?: React.ReactNode;
}

/**
 * How far the buttons sit in from the edge they are held against.
 *
 * Padding on the overlay rather than an inset on each button, so the two are
 * written once and a zone with only one of them drawn keeps the other's
 * position.
 */
const buttonInsetClasses: Record<NebaSize, string> = {
  xs: 'p-1',
  sm: 'p-1.5',
  md: 'p-2',
  lg: 'p-3',
  xl: 'p-4'
};

/** And the air between an inline button and the strip it flanks. */
const buttonGapClasses: Record<NebaSize, string> = {
  xs: 'gap-1',
  sm: 'gap-1.5',
  md: 'gap-2',
  lg: 'gap-3',
  xl: 'gap-4'
};

/** How far a press has to travel before it stops being a click. */
const DRAG_THRESHOLD = 4;

/** Under this, a press in `hold` mode was a tap and moves one item instead. */
const TAP_MS = 140;

/** A reader who has asked for less motion gets the cut rather than the travel. */
function scrollBehavior(): ScrollBehavior {
  return queryMatches(reducedMotionQuery) ? 'auto' : 'smooth';
}

/**
 * How much of the zone the inline lanes take while they are only held open,
 * or nothing when they are not.
 *
 * Until it has measured itself, an inline `auto` zone draws both lanes with
 * nothing visible in them, because overflowing is what a strip is there for and
 * a lane that arrived after the first paint pushed every item inward. But the
 * question that first measurement answers is still whether the strip overflows
 * the room it would have *without* them. Asked of the room it has with them, a
 * strip that fits only once they are gone would keep them and turn into a
 * scroller.
 *
 * The room is the root's, less the scroller's own box: everything else in an
 * inline root is the two lanes and the gaps beside them.
 */
function heldLaneExtent(scroller: HTMLElement, horizontal: boolean): number {
  const root = scroller.parentElement;
  // The leading lane is the scroller's previous sibling, and it says whether it
  // is only held open: `data-held`, which `scrollButton` writes.
  if (!root || !scroller.previousElementSibling?.hasAttribute('data-held')) return 0;

  const style = getComputedStyle(root);
  const inner = horizontal
    ? root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    : root.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);

  return Math.max(0, inner - (horizontal ? scroller.offsetWidth : scroller.offsetHeight));
}

/**
 * A strip of anything, laid out in one direction and scrolled in it.
 *
 * The mechanism is an ordinary scroll container, and everything the component
 * offers is a way of driving one. Swiping on a phone, two-finger dragging on a
 * trackpad, the arrow keys and the scrollbar are the browser's own and are
 * never intercepted; what is added on top is a pair of buttons for the pointer
 * that has neither a wheel nor a finger, a mouse drag for the strip that reads
 * as something to pull rather than something to page, and — only where it is
 * asked for — the wheel turned onto the axis the strip runs along.
 *
 * Nothing is transformed. A translated track would have to argue for an
 * exception to the house rule; a scroll offset does not, and it is also what
 * makes the strip run the other way under RTL without being told, keeps the
 * scrollbar honest, and lets the browser scroll a focused child into view.
 *
 * `lines` is what separates this from a Carousel: a Carousel is one thing at a
 * time and knows which one, a ScrollZone is a shelf that happens to be longer
 * than the room it is in.
 */
export const ScrollZone = React.forwardRef<HTMLDivElement, ScrollZoneProps>(
  function ScrollZone(rawProps, ref) {
    const {
      orientation = 'horizontal',
      lines = 1,
      spacing = 2,
      buttons = 'auto',
      buttonPlacement = 'inline',
      mode = 'item',
      step = 1,
      speed = 900,
      snap = false,
      drag = true,
      wheel = false,
      scrollbar = false,
      variant = 'solid',
      size = 'md',
      color = 'primary',
      density = 'default',
      locale,
      label,
      previousLabel,
      nextLabel,
      scrollerRef: scrollerRefProp,
      onScroll,
      className,
      style,
      children,
      ...props
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale']);

    const messages = useMessages(scrollMessages, locale);
    const horizontal = orientation === 'horizontal';
    const rows = Math.max(1, Math.round(lines));
    const items = Math.max(1, Math.round(step));

    const scrollerRef = React.useRef<HTMLDivElement>(null);
    const trackRef = React.useRef<HTMLDivElement>(null);

    const setScrollerRef = useMergedRef(scrollerRef, scrollerRefProp);

    /** Whether there is anything left in each direction, as one object so a
     *  measurement that changed nothing costs no render — or `null` before the
     *  first measurement, which on a server and while hydrating is always. */
    const [reach, setReach] = React.useState<{ back: boolean; forward: boolean } | null>(null);
    // The button holding the focus, which an overlaid `auto` button that runs
    // out is kept for: taking it away would take the focus with it.
    const [held, setHeld] = React.useState<'back' | 'forward' | null>(null);

    /** The wheel, while it is on; the measurement below tells it what changed. */
    const wheelRef = React.useRef<AxisWheelBinding | null>(null);

    const measure = React.useCallback(() => {
      const el = scrollerRef.current;
      if (!el) return;

      wheelRef.current?.check();

      const extent = horizontal ? el.clientWidth : el.clientHeight;
      const total = horizontal ? el.scrollWidth : el.scrollHeight;
      // `abs`, because a right-to-left container counts its scroll backwards from
      // zero. How far along we are is a distance either way.
      const along = Math.abs(horizontal ? el.scrollLeft : el.scrollTop);
      const room = extent + heldLaneExtent(el, horizontal);

      setReach((previous) => {
        const back = along > 1;
        const forward = total - room - along > 1;

        return previous?.back === back && previous.forward === forward
          ? previous
          : { back, forward };
      });
    }, [horizontal]);

    /*
     * Three things change what the buttons should say, and only one of them is an
     * event: the strip being scrolled, the zone being resized, and the content
     * inside it changing size. The observer covers the last two — including the
     * case that matters most, a zone that mounts inside a closed Accordion or an
     * unselected Tab and is zero wide until it is opened.
     *
     * A layout effect, so a zone rendered in the browser has its answer before
     * it is first painted, and its lanes are already where they will stay.
     */
    useLayoutEffectOnClient(() => {
      const el = scrollerRef.current;
      const track = trackRef.current;
      if (!el) return;

      measure();

      const stops = [observeResize(el, measure), track ? observeResize(track, measure) : null];

      return () => {
        for (const stop of stops) stop?.();
      };
    }, [measure]);

    /** Which way "forward" is on the physical axis: flipped under RTL. */
    const forwardSign = React.useCallback(() => {
      const el = scrollerRef.current;
      if (!el || !horizontal) return 1;

      return getComputedStyle(el).direction === 'rtl' ? -1 : 1;
    }, [horizontal]);

    const scrollByPixels = React.useCallback(
      (distance: number, smooth: boolean) => {
        const el = scrollerRef.current;
        if (!el) return;

        const behavior = smooth ? scrollBehavior() : 'auto';
        el.scrollBy(horizontal ? { left: distance, behavior } : { top: distance, behavior });
      },
      [horizontal]
    );

    /**
     * Where each child starts, measured from the leading edge of the viewport and
     * signed so that ahead is positive in both writing directions.
     *
     * Distinct offsets rather than one per child, which is what makes `lines`
     * work: four children stacked two by two are two columns, and pressing next
     * once should move one column rather than half of one.
     */
    const itemStarts = React.useCallback(() => {
      const el = scrollerRef.current;
      const track = trackRef.current;
      if (!el || !track) return [];

      const rtl = horizontal && getComputedStyle(el).direction === 'rtl';
      const edge = horizontal ? (rtl ? 'right' : 'left') : 'top';
      const sign = rtl ? -1 : 1;
      const origin = el.getBoundingClientRect()[edge];
      // The rects are as drawn and a scroll is in the strip's own pixels, so
      // inside a scaled ancestor a step moved a fraction of an item.
      const scale = drawnScale(el)[horizontal ? 'x' : 'y'];

      const starts: number[] = [];
      for (const child of Array.from(track.children) as HTMLElement[]) {
        const start = Math.round(((child.getBoundingClientRect()[edge] - origin) * sign) / scale);
        if (!starts.includes(start)) starts.push(start);
      }

      return starts.sort((a, b) => a - b);
    }, [horizontal]);

    /** One press, in whichever unit `mode` is counted in. */
    const advance = React.useCallback(
      (forward: boolean, unit: ScrollZoneMode = mode) => {
        const el = scrollerRef.current;
        if (!el) return;

        const sign = forwardSign();
        const extent = horizontal ? el.clientWidth : el.clientHeight;

        if (unit === 'page') {
          scrollByPixels(extent * (forward ? 1 : -1) * sign, true);
          return;
        }

        // An item, and it is measured rather than assumed: the children of a
        // ScrollZone are whatever the caller put there, so no two of them are
        // necessarily the same width.
        const starts = itemStarts();
        const ahead = starts.filter((start) => start > 1);
        const behind = starts.filter((start) => start < -1);
        const target = forward ? ahead[items - 1] : behind[behind.length - items];

        if (target === undefined) {
          // Nothing that far along: go as far as there is. Without this, the last
          // half-item of a strip would be unreachable by button.
          scrollByPixels(extent * (forward ? 1 : -1) * sign, true);
          return;
        }

        scrollByPixels(target * sign, true);
      },
      [forwardSign, horizontal, itemStarts, items, mode, scrollByPixels]
    );

    /*
     * `hold` — a frame loop rather than an interval, so the strip moves at
     * `speed` pixels a second whatever the display is doing. The whole gesture is
     * torn down through one ref, because the pointerup that would normally end it
     * never arrives if the zone is unmounted mid-press.
     */
    const holdRef = React.useRef<(() => void) | null>(null);

    React.useEffect(() => () => holdRef.current?.(), []);

    const beginHold = React.useCallback(
      (forward: boolean, stop: 'pointerup' | 'keyup') => {
        if (holdRef.current) return;

        const sign = forwardSign();
        const started = performance.now();
        let previous = started;
        let frame = 0;

        const tick = (now: number) => {
          const elapsed = now - previous;
          previous = now;
          scrollByPixels(((speed * elapsed) / 1000) * (forward ? 1 : -1) * sign, false);
          frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);

        const release = () => {
          cancelAnimationFrame(frame);
          holdRef.current = null;
          window.removeEventListener(stop, release);
          window.removeEventListener('pointercancel', release);
          // A press released outside the browser window throws neither of the
          // two above, and a frame loop nobody can stop is the worst kind.
          window.removeEventListener('blur', release);
          // A press shorter than a hold was a click, and a click that scrolled
          // three pixels reads as a broken button.
          if (performance.now() - started < TAP_MS) advance(forward, 'item');
        };

        holdRef.current = release;
        window.addEventListener(stop, release);
        window.addEventListener('pointercancel', release);
        window.addEventListener('blur', release);
      },
      [advance, forwardSign, scrollByPixels, speed]
    );

    /*
     * Dragging. Mouse and pen only — a finger already scrolls, and the browser's
     * own scrolling has momentum, rubber-banding and a scrollbar that no handler
     * reproduces.
     *
     * Not `beginPointerDrag`, and deliberately. That helper takes the pointer and
     * the document's selection at the press, which is right for a handle that
     * exists only to be dragged; this is the strip itself, where a press is far
     * more often a click on a card inside it. Nothing is taken until the pointer
     * has moved past the threshold, which is what keeps a plain click able to
     * select text and focus what it landed on.
     */
    const dragRef = React.useRef<(() => void) | null>(null);

    React.useEffect(() => () => dragRef.current?.(), []);

    function beginDrag(event: React.PointerEvent<HTMLDivElement>) {
      if (!drag || event.pointerType === 'touch' || event.button !== 0) return;

      // A press released outside the page never reaches the listeners below, so
      // the drag before this one is torn down here rather than never.
      dragRef.current?.();

      const el = event.currentTarget;
      const fromX = event.clientX;
      const fromY = event.clientY;
      const fromLeft = el.scrollLeft;
      const fromTop = el.scrollTop;
      // A pointer moves in screen pixels and the strip scrolls in its own, so
      // inside a scaled ancestor — a Mockup's screen, a zoom entrance — the
      // content would run ahead of the hand or lag behind it. The threshold
      // stays in screen pixels: it is about how far the hand went.
      const scale = drawnScale(el);
      let dragging = false;

      // Taken off the document for the length of the drag rather than fixed with
      // `preventDefault`, which would also stop the browser focusing what was
      // pressed. Written prefixed and through `setProperty` because WebKit
      // implements only `-webkit-user-select`.
      const selection = document.body.style.getPropertyValue('-webkit-user-select');

      const move = (moveEvent: PointerEvent) => {
        // A press let go outside the strip before the threshold sends its
        // pointerup somewhere else, so the first move to come back with no
        // button held is the end of it. Left in place, these listeners would
        // turn the next hover over the strip into a drag.
        if (moveEvent.buttons === 0) {
          release();
          return;
        }

        const dx = moveEvent.clientX - fromX;
        const dy = moveEvent.clientY - fromY;

        if (!dragging) {
          if (Math.abs(horizontal ? dx : dy) < DRAG_THRESHOLD) return;
          dragging = true;
          el.setPointerCapture(moveEvent.pointerId);
          el.dataset.dragging = 'true';
          document.body.style.setProperty('-webkit-user-select', 'none');
          // A mandatory snap answers every offset written below by jumping to
          // the nearest child, so the strip stepped instead of following the
          // pointer. It is held off for the drag and handed back on release,
          // where the strip settles on the nearest child once.
          if (snap) el.style.scrollSnapType = 'none';
        }

        if (horizontal) el.scrollLeft = fromLeft - dx / scale.x;
        else el.scrollTop = fromTop - dy / scale.y;
      };

      const release = () => {
        dragRef.current = null;
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', end);
        el.removeEventListener('pointercancel', release);
        delete el.dataset.dragging;
        el.style.removeProperty('scroll-snap-type');

        if (selection) document.body.style.setProperty('-webkit-user-select', selection);
        else document.body.style.removeProperty('-webkit-user-select');
      };

      const end = () => {
        const moved = dragging;
        release();

        if (!moved) return;

        // The pointerup that ends a drag is still followed by a click, and that
        // click lands on whatever card the strip happened to stop under. It is
        // swallowed on the way down, and the listener is dropped on the next task
        // in case no click was coming.
        const swallow = (clickEvent: MouseEvent) => {
          clickEvent.stopPropagation();
          clickEvent.preventDefault();
        };

        el.addEventListener('click', swallow, { capture: true, once: true });
        window.setTimeout(() => el.removeEventListener('click', swallow, true), 0);
      };

      dragRef.current = release;
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', release);
    }

    /*
     * The wheel, on the axis the strip is not pointing along. `internal/wheel.ts`
     * is the handler, shared with the Tabs bar, which has the same problem and
     * fewer ways out of it. Attached only while the strip overflows, which the
     * measurement above tells it about: a strip that fits has nowhere to send
     * the wheel, and a listener that may cancel it makes the browser wait on
     * the page before scrolling it under the pointer.
     */
    React.useEffect(() => {
      const el = scrollerRef.current;
      if (!el || !wheel || !horizontal) return;

      const binding = bindAxisWheelWhileOverflowing(el);

      wheelRef.current = binding;

      return () => {
        binding.stop();
        wheelRef.current = null;
      };
    }, [horizontal, wheel]);

    function pressHandlers(forward: boolean) {
      if (mode !== 'hold') {
        return { onClick: () => advance(forward) };
      }

      return {
        onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
          if (event.button !== 0) return;
          beginHold(forward, 'pointerup');
        },
        // The keyboard's own half of a hold. Without it the button is a control a
        // pointer can use and a keyboard cannot, which is the one thing a scroll
        // affordance must never be.
        onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          beginHold(forward, 'keyup');
        }
      };
    }

    const inline = buttonPlacement === 'inline';
    const canGoBack = reach?.back ?? false;
    const canGoForward = reach?.forward ?? false;
    // Before its first measurement an inline `auto` zone holds both lanes open
    // with nothing visible in them, so the server's HTML already has the shape a
    // strip that overflows will have. What the lanes do from then on is exactly
    // what they would have done had they not been there first: see
    // `heldLaneExtent`.
    const holding = reach === null && inline && buttons === 'auto';

    const drawn =
      buttons !== 'none' && (buttons === 'always' || holding || canGoBack || canGoForward);

    function scrollButton(forward: boolean) {
      const available = forward ? canGoForward : canGoBack;
      // What `auto` does at an end is decided by what the absence would cost. An
      // overlay button takes no space, so the one with nowhere to go is not drawn
      // at all. An inline one sits in a lane that is kept either way — a lane that
      // came and went would resize the strip under the pointer that had just
      // reached the end of it — and an emptied lane is not a lighter row, it is
      // the same row reading as stray padding at the edge every reader meets
      // first. So it stays and is `disabled`, in the width it was occupying
      // anyway, which is what `always` was already doing there.
      //
      // Either way it is disabled rather than gone while it holds the focus —
      // pressing it is what ran it out — and an overlaid one goes once the
      // focus has left it.
      const side = forward ? 'forward' : 'back';
      if (buttons === 'auto' && !available && !inline && held !== side) return <span />;

      const turn = horizontal
        ? forward
          ? '-rotate-90 rtl:rotate-90'
          : 'rotate-90 rtl:-rotate-90'
        : forward
          ? ''
          : 'rotate-180';

      const button = (
        <IconButton
          variant={variant}
          size={size}
          color={color}
          density={density}
          elevation={1}
          label={forward ? (nextLabel ?? messages.next) : (previousLabel ?? messages.previous)}
          disabled={!available}
          focusableWhenDisabled
          onFocus={() => setHeld(side)}
          onBlur={() => setHeld((current) => (current === side ? null : current))}
          className="pointer-events-auto"
          // Drawn pointing down and turned, which is the one allowance the
          // no-transform rule makes.
          icon={
            <span className={cx('flex items-center', turn)}>
              <ChevronIcon />
            </span>
          }
          {...pressHandlers(forward)}
        />
      );

      if (!inline) {
        return button;
      }

      return (
        <span
          data-held={holding ? '' : undefined}
          className="flex shrink-0 items-center justify-center"
          // Hidden rather than left out, so the lane is already as wide as it
          // will be; a hidden button cannot take the focus or be announced.
          style={holding ? { visibility: 'hidden' } : undefined}
        >
          {button}
        </span>
      );
    }

    return (
      <div
        ref={ref}
        // A flex column, so a zone that was given a height passes it to the
        // scroller: a vertical strip only scrolls if something bounds it, and the
        // thing a caller sizes is the component rather than the box inside it.
        className={cx(
          'relative flex min-w-0',
          inline && horizontal ? 'flex-row items-stretch' : 'flex-col',
          inline ? buttonGapClasses[size] : '',
          className
        )}
        // Two slots rather than the whole set: a ScrollZone draws no sheet, so the
        // family only ever shows up in the focus ring the scroller takes. The
        // buttons are real IconButtons and carry their own.
        style={
          {
            '--n-ring': `var(--neba-${color}-ring)`,
            ...style
          } as React.CSSProperties
        }
        {...props}
      >
        {drawn && inline ? scrollButton(false) : null}

        <div
          ref={setScrollerRef}
          // Focusable, so the strip can be scrolled with the arrow keys by whoever
          // is not using a pointer. That is the browser's own key handling on a
          // scroll container, which means it is already right under RTL — a
          // handler of ours mapping ArrowRight to "forward" would not have been.
          // Only while there is somewhere to go: a row of chips that fits is a
          // tab stop that does nothing, one for every row on the page.
          tabIndex={canGoBack || canGoForward ? 0 : -1}
          // Always a group with a name, never a bare focusable `<div>`. A tab
          // stop that announces nothing is worse than one that says only what
          // kind of thing it is. `label` says what is *in* it; the fallback says
          // what it is.
          role="group"
          aria-label={label ?? messages.label}
          className={cx(
            // `grow` with the basis left at `auto`, never `flex-1`: a zero basis
            // in a column whose own height is `auto` resolves to no height at all,
            // and a horizontal strip would come out flat.
            'min-h-0 min-w-0 grow',
            // The strip clips at its padding box, and what it holds is most often
            // a row of things to press, whose focus rings are drawn 4px outside
            // them. Across a horizontal strip that is room the padding gives and
            // the negative margin takes back, so the zone keeps its height and
            // only the gap beside it is overlapped. Not across a vertical one,
            // nor along either: a strip 4px wider than its zone pushes a page
            // laid out edge to edge sideways, and the lanes are measured off the
            // strip's own box.
            horizontal
              ? 'overflow-x-auto overflow-y-hidden py-1 -my-1'
              : 'overflow-y-auto overflow-x-hidden',
            // Along the strip, the browser scrolls a child the focus moves to only
            // as far as its own edge, which leaves its ring outside. Not with
            // `snap`, where the same padding would set every child 4px in from
            // the edge it snaps to.
            snap ? '' : horizontal ? 'scroll-px-1' : 'scroll-py-1',
            // The other half of the same rule, for the gestures the browser
            // scrolls itself: a finger, a sideways trackpad swipe, and the wheel
            // over a vertical zone all stop at the ends rather than carrying on
            // into the page behind.
            'overscroll-contain',
            snap ? (horizontal ? 'snap-x snap-mandatory' : 'snap-y snap-mandatory') : '',
            scrollbar ? '' : '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            drag && (canGoBack || canGoForward)
              ? 'cursor-grab data-[dragging]:cursor-grabbing'
              : '',
            'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:[outline-offset:-2px]'
          )}
          onScroll={(event) => {
            measure();
            onScroll?.(event);
          }}
          onPointerDown={beginDrag}
        >
          <div
            ref={trackRef}
            className={cx(snap ? '[&>*]:snap-start' : '')}
            // The whole track is laid out inline rather than in utilities, for the
            // reason `internal/grid.ts` gives: `repeat(3, auto)` is a count the
            // caller picked and Tailwind only ever sees class names written out
            // literally. Half of the declaration in a class and half of it here
            // would be two places to read one layout.
            //
            // A grid rather than a flex row, because `lines` is exactly the thing
            // flex cannot state: a wrapping row wraps at the viewport, and what is
            // wanted here is a fixed number of rows and as many columns as it
            // takes.
            style={{
              display: 'grid',
              gap: spacingValue(spacing),
              gridAutoFlow: horizontal ? 'column' : 'row',
              ...(horizontal
                ? {
                    // `max-content`, or the track would be squeezed back to the
                    // width of the box it is supposed to be longer than.
                    width: 'max-content',
                    gridTemplateRows: `repeat(${rows}, auto)`,
                    gridAutoColumns: 'max-content'
                  }
                : {
                    gridTemplateColumns: `repeat(${rows}, minmax(0, 1fr))`,
                    gridAutoRows: 'max-content'
                  })
            }}
          >
            {children}
          </div>
        </div>

        {drawn && inline ? scrollButton(true) : null}

        {drawn && !inline ? (
          <div
            className={cx(
              'pointer-events-none absolute inset-0 flex justify-between',
              horizontal ? 'items-center' : 'flex-col items-center',
              buttonInsetClasses[size]
            )}
          >
            {scrollButton(false)}
            {scrollButton(true)}
          </div>
        ) : null}
      </div>
    );
  }
);
