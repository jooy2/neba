'use client';

import * as React from 'react';
import { IconButton } from '../icon-button/IconButton.js';
import { childKey } from '../../internal/children.js';
import { carouselMessages, fillMessage, useMessages } from '../../internal/i18n.js';
import { ChevronIcon, PauseIcon, PlayIcon } from '../../internal/icons.js';
import { usePrefersReducedMotion } from '../../internal/media.js';
import { observeVisibility } from '../../internal/observe.js';
import {
  cx,
  radiusClasses,
  srOnlyClasses,
  surfaceClasses,
  surfaceSlots,
  transitionClasses
} from '../../internal/styles.js';
import type { NebaElevation, NebaSize, NebaStyleProps } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

export interface CarouselProps
  extends
    NebaStyleProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, 'color' | 'defaultValue' | 'onChange'> {
  /**
   * Drop shadow depth of the frame. `0` — the default — is flat.
   * @default 0
   */
  elevation?: NebaElevation;
  /** Which slide is showing, counted from 0. Use with `onValueChange`. */
  value?: number;
  /** Which starts showing, for an uncontrolled carousel. @default 0 */
  defaultValue?: number;
  onValueChange?: (index: number) => void;
  /**
   * Whether the arrows wrap from the last slide back to the first. With it off
   * they go inert at the ends instead, which is the honest thing for a set that
   * has a beginning and an end — a gallery of three photographs does, a rotating
   * banner does not.
   * @default true
   */
  loop?: boolean;
  /**
   * Advances on its own.
   *
   * Off by default and deliberately so: a carousel that moves while it is being
   * read is the most complained-about pattern on the web. It pauses on hover,
   * on focus anywhere inside it, while the tab is in the background and while
   * the strip is scrolled out of view, and it does not start at all for a
   * reader who has asked for reduced motion.
   *
   * Turning it on draws a button that stops it, in the row under the frame
   * beside the dots. There is no prop to take that button away: hover and focus
   * are not a mechanism for a reader holding a phone or a magnifier, and a
   * caller who wants a control of their own can drive `value` and leave this
   * off.
   * @default false
   */
  autoPlay?: boolean;
  /** How long each slide is held, in milliseconds. @default 5000 */
  interval?: number;
  /** The previous/next buttons. @default true */
  arrows?: boolean;
  /** The row of position dots under the frame. @default true */
  indicators?: boolean;
  /**
   * Which language the carousel names itself in — a BCP 47 tag such as `ko`, `pt-BR` or
   * `zh-Hant`. Unsupported tags fall back to English.
   *
   * The strings below write the words out instead; this is for the far more
   * common case where the page already knows its own language.
   */
  locale?: string;
  /** The carousel's accessible name. Defaults to the `locale`'s word for it. */
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  /**
   * The rotation control's two names — what it says while the slides are
   * advancing, and what it says once they have been stopped. Default to the
   * `locale`'s wording.
   */
  pauseLabel?: string;
  playLabel?: string;
  /**
   * How one slide is named to a screen reader, and how its dot is labelled.
   * Defaults to the `locale`'s wording.
   */
  slideLabel?: (index: number, count: number) => string;
  /** The slides. Every top-level child becomes one. */
  children?: React.ReactNode;
}

/**
 * The frame, in the three weights a *container* says them — undyed, exactly as
 * on Box and Accordion. A carousel holds other people's pictures.
 */
const variantClasses: Record<NonNullable<NebaStyleProps['variant']>, string> = {
  solid:
    surfaceClasses +
    ' text-(--neba-fg) bg-(--n-panel-hover) ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-solid)]',
  outline:
    surfaceClasses +
    ' border text-(--neba-fg) bg-(--n-panel) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)]',
  // No frame at all — the slides are the whole component. What to reach for when
  // the pictures already have edges of their own.
  text: 'text-(--neba-fg) bg-transparent'
};

/** How far the arrows sit in from the frame's edge. */
const arrowInsetClasses: Record<NebaSize, string> = {
  xs: 'start-1 end-1',
  sm: 'start-1.5 end-1.5',
  md: 'start-2 end-2',
  lg: 'start-3 end-3',
  xl: 'start-4 end-4'
};

/**
 * The dot ladder. A current dot is a short bar rather than a bigger circle: it
 * grows along the row it is in, so the row's height never changes and the dots
 * either side of it do not move.
 */
const dotClasses: Record<NebaSize, { rest: string; current: string; gap: string }> = {
  xs: { rest: 'h-1 w-1', current: 'h-1 w-3', gap: 'gap-1' },
  sm: { rest: 'h-1 w-1', current: 'h-1 w-3.5', gap: 'gap-1' },
  md: { rest: 'h-1.5 w-1.5', current: 'h-1.5 w-4', gap: 'gap-1.5' },
  lg: { rest: 'h-1.5 w-1.5', current: 'h-1.5 w-5', gap: 'gap-2' },
  xl: { rest: 'h-2 w-2', current: 'h-2 w-6', gap: 'gap-2' }
};

/** The same gaps as lengths, for the target each dot is pressed by. */
const dotGapValues: Record<NebaSize, string> = {
  xs: '0.25rem',
  sm: '0.25rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.5rem'
};

/**
 * Scrolls the strip to a slide, and raises `settling` for as long as a smooth
 * scroll of our own may still be travelling. Returns what clears its timer.
 *
 * The strip is scrolled rather than the slide scrolled into view, because
 * `scrollIntoView` moves every scroll container above the slide as well — the
 * page included, so a reader who had scrolled past an autoplaying strip was
 * pulled back up to it on every turn. Every slide is exactly the width of the
 * frame, which is what makes the offset a multiple of it; RTL counts backwards
 * from zero.
 */
const scrollStrip = ({
  track,
  settling,
  at,
  instant
}: {
  track: HTMLDivElement | null;
  settling: React.RefObject<boolean>;
  at: number;
  instant: boolean;
}) => {
  if (track) {
    const sign = getComputedStyle(track).direction === 'rtl' ? -1 : 1;

    track.scrollTo({
      left: sign * at * track.clientWidth,
      ...(instant ? { behavior: 'instant' as ScrollBehavior } : null)
    });
  }

  settling.current = true;
  const timer = window.setTimeout(() => {
    settling.current = false;
  }, 700);

  return () => window.clearTimeout(timer);
};

/**
 * A strip of slides, one of which is in view.
 *
 * The mechanism is a scroll container with CSS scroll snapping, and everything
 * good about this component follows from that one choice. Swiping on a phone and
 * two-finger dragging on a trackpad both work because they are the browser's own
 * scrolling and not a gesture handler pretending to be it. The strip runs the
 * other way under RTL without being told, because scrolling is directional and
 * `translate` is not. And nothing is transformed — the house rule against moving
 * a surface holds here for free, where a translated track would have had to
 * argue for an exception.
 *
 * The motion is `scroll-behavior: smooth`, which means a reader who has asked
 * for reduced motion gets an instant cut from the same code path rather than
 * from a second one written to remember them.
 *
 * The same choice is what the component leaves out. A fade cannot be drawn
 * over a scroll offset, a vertical strip is what a scrolling list already is,
 * and several slides in view at once is a ScrollZone.
 *
 * Slides are not a sub-component. Every top-level child is wrapped in its own
 * slide, so `<Carousel><img /><img /></Carousel>` is the whole API — and the
 * wrapper is what carries the snap point, the width and the
 * `role="group"`/`aria-roledescription="slide"` pair a screen reader needs, none
 * of which a caller should have to remember to put on a photograph.
 */
export const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(
  function Carousel(rawProps, ref) {
    const {
      variant = 'outline',
      size = 'md',
      color = 'primary',
      density = 'default',
      elevation = 0,
      value,
      defaultValue = 0,
      onValueChange,
      loop = true,
      autoPlay = false,
      interval = 5000,
      arrows = true,
      indicators = true,
      locale,
      label,
      previousLabel,
      nextLabel,
      pauseLabel,
      playLabel,
      slideLabel,
      className,
      style,
      children,
      onPointerEnter,
      onPointerLeave,
      onFocus,
      onBlur,
      ...props
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale']);

    const messages = useMessages(carouselMessages, locale);
    const nameSlide =
      slideLabel ??
      ((index: number, total: number) =>
        fillMessage(messages.slide, { index: String(index), total: String(total) }));

    // `toArray` is what drops the `null`s and `false`s a conditional slide leaves
    // behind, and what gives every remaining child a stable key.
    const slides = React.Children.toArray(children);
    const count = slides.length;

    const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
    const index = Math.min(Math.max(value ?? uncontrolled, 0), Math.max(count - 1, 0));
    /*
     * The slide the strip opens on, kept from the first render. The effect
     * below scrolls there, but only once the page is running, so a server's
     * HTML showed the first slide until hydration and then jumped.
     * `scroll-initial-target` on that slide has the browser open the strip
     * there from the first paint; where it is not supported the effect still
     * does it, as before. It only decides where the strip *starts*, so it is
     * left where it was put.
     */
    const [initialIndex] = React.useState(index);

    const trackRef = React.useRef<HTMLDivElement>(null);
    // Set while the index is catching up with a scroll the reader performed. The
    // effect below skips those, or every drag would be answered by a scroll back
    // to where the browser had already put us.
    const fromScroll = React.useRef(false);
    const mounted = React.useRef(false);
    // Raised while a smooth scroll of our own is still travelling. Without it the
    // scroll events thrown on the way from slide 0 to slide 2 would each be read
    // as the reader landing on slide 1.
    const settling = React.useRef(false);
    // The last swipe and the one already answered; see the effect that reads them.
    const [swipe, setSwipe] = React.useState<{ to: number } | null>(null);
    const answered = React.useRef<{ to: number } | null>(null);
    // Three ways of not advancing, and they have to stay apart. The pointer and
    // the focus each hold the strip for as long as they are inside it, and one
    // leaving must not let it go while the other is still there — a mouse brushing
    // past must not restart a strip a keyboard reader is reading. `stopped` is the
    // reader pressing the button and lasts until they press it again.
    const [hovered, setHovered] = React.useState(false);
    const [focused, setFocused] = React.useState(false);
    const paused = hovered || focused;
    const [stopped, setStopped] = React.useState(false);

    const go = React.useCallback(
      (next: number, viaScroll = false) => {
        if (count === 0) {
          return;
        }

        const wrapped = loop
          ? ((next % count) + count) % count
          : Math.min(Math.max(next, 0), count - 1);

        fromScroll.current = viaScroll;

        if (viaScroll) {
          setSwipe({ to: wrapped });
        }
        if (value === undefined) {
          setUncontrolled(wrapped);
        }
        if (wrapped !== index) {
          onValueChange?.(wrapped);
        }
      },
      [count, loop, value, index, onValueChange]
    );

    // The timer reads the latest `go` through this rather than listing it: `go`
    // is rebuilt whenever an inline `onValueChange` is, so a parent rendering
    // more often than `interval` restarted the countdown every time and the strip
    // never turned.
    const goRef = React.useRef(go);

    React.useEffect(() => {
      goRef.current = go;
    });

    React.useEffect(() => {
      if (fromScroll.current) {
        fromScroll.current = false;
        return;
      }

      // The first pass has nothing to do on slide 0, which is where the browser
      // already has the strip. On any other `defaultValue` it has to move, or the
      // dots say slide 3 over a track still showing slide 1 — and it moves at
      // once, since there is nothing yet for a reader to watch travel.
      const first = !mounted.current;
      mounted.current = true;

      if (first && index === 0) {
        return;
      }

      return scrollStrip({ track: trackRef.current, settling, at: index, instant: first });
    }, [index]);

    /*
     * A swipe the owner did not take. A controlled carousel moves only when its
     * `value` does, so a swipe it refuses changes no index and the effect above
     * never runs: the strip stayed on the slide the reader swiped to while the
     * dots and the live region named the old one, and `fromScroll` stayed up and
     * swallowed the owner's next change. Once the answer is in, the strip goes
     * back. `answered` keeps a swipe from being handled twice when the index
     * moves later for another reason.
     */
    React.useEffect(() => {
      if (swipe === null || answered.current === swipe) {
        return undefined;
      }

      answered.current = swipe;

      if (swipe.to === index) {
        return undefined;
      }

      fromScroll.current = false;

      return scrollStrip({ track: trackRef.current, settling, at: index, instant: false });
    }, [swipe, index]);

    /**
     * Where the strip has settled, read off the scroll offset rather than measured
     * per slide: every slide is exactly the width of the frame, so the offset
     * divided by that width *is* the index. `Math.abs` is what makes it hold under
     * RTL, where a scroll position counts backwards from zero.
     */
    const handleScroll = () => {
      const track = trackRef.current;
      // `settling` is tested before anything is measured, and that order is the
      // point: a smooth scroll of our own throws events for most of a second, and
      // those are exactly the ones with nothing to answer. Reading `clientWidth`
      // first would force a layout on every one of them.
      if (settling.current || !track || track.clientWidth === 0) {
        return;
      }

      const nearest = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
      if (nearest !== index && nearest >= 0 && nearest < count) {
        go(nearest, true);
      }
    };

    // Subscribed rather than read once inside the effect below: a reader who
    // turns the setting on while a strip is already running has asked for it to
    // stop, and a value read at setup would go on advancing until something else
    // happened to re-run the effect.
    const reduced = usePrefersReducedMotion();

    /*
     * Whether the strip is scrolled out of view. A slide show nobody can see is
     * one nobody is watching, so the timer is not merely skipped but stopped:
     * a reader who scrolls back gets a full `interval` on the slide they left,
     * rather than a strip that has gone round twice or turns the moment it
     * arrives. Watched only while it would rotate, and unknown until the
     * observer first answers: the timer waits for that answer rather than
     * assuming the strip is in view, or a strip below the fold with a short
     * `interval` could turn once before it was told it is out of sight. Where
     * there is no observer to ask, it is taken to be in view.
     */
    const [offscreen, setOffscreen] = React.useState<boolean | null>(null);
    const watches = autoPlay && !stopped && !reduced && count > 1;

    React.useEffect(() => {
      const track = trackRef.current;

      if (!watches || !track) {
        return;
      }

      // A fresh subscription is told at once where the strip is, so an answer
      // left over from the last one is corrected before it can hold anything.
      const stop = observeVisibility(track, 0, (visible) => setOffscreen(!visible));

      if (!stop) {
        setOffscreen(false);
      }

      return stop ?? undefined;
    }, [watches]);

    React.useEffect(() => {
      // A reader who has asked for less motion has asked for this in particular.
      if (!autoPlay || stopped || paused || reduced || offscreen !== false || count < 2) {
        return;
      }

      const timer = window.setInterval(() => {
        if (document.hidden) {
          return;
        }
        goRef.current(index + 1);
      }, interval);

      return () => window.clearInterval(timer);
    }, [autoPlay, stopped, paused, reduced, offscreen, count, interval, index]);

    const atStart = index <= 0;
    const atEnd = index >= count - 1;

    /*
     * Whether this carousel rotates at all — which is the question the control
     * and the live region both turn on, and it is not the same as `autoPlay`. A
     * strip of one slide has nowhere to go, and a reader who has asked for less
     * motion is never going to see it move, so drawing a button that claims to
     * stop it would be a control with nothing behind it.
     */
    const rotates = autoPlay && !reduced && count > 1;
    const showDots = indicators && count > 1;

    return (
      <div
        ref={ref}
        role="region"
        aria-roledescription="carousel"
        aria-label={label ?? messages.label}
        className={cx('flex flex-col', className ?? '')}
        style={{ ...surfaceSlots(color, elevation), ...style }}
        // Hover and focus both stop the timer. The second one is the important
        // one: a keyboard reader who has tabbed into a slide is reading it. A
        // caller's own handlers run beside these rather than replacing them.
        onPointerEnter={(event) => {
          setHovered(true);
          onPointerEnter?.(event);
        }}
        onPointerLeave={(event) => {
          setHovered(false);
          onPointerLeave?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          // Moving between two controls inside the strip is not leaving it.
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setFocused(false);
          }

          onBlur?.(event);
        }}
        {...props}
      >
        <div
          className={
            'relative min-w-0 overflow-hidden ' +
            radiusClasses[size] +
            ' ' +
            variantClasses[variant] +
            ' ' +
            transitionClasses
          }
        >
          <div
            ref={trackRef}
            // Focusable, so the strip can be scrolled with the arrow keys by
            // whoever is not using a pointer. That is the browser's own key
            // handling on a scroll container, which means it is already right
            // under RTL — a handler of ours mapping ArrowRight to "next" would not
            // have been.
            tabIndex={0}
            role="group"
            aria-label={label ?? messages.label}
            className={
              'flex min-w-0 snap-x snap-mandatory overflow-x-auto scroll-smooth ' +
              'motion-reduce:scroll-auto ' +
              // The strip is driven by buttons and by dragging; a scrollbar under
              // it is a third control saying the same thing.
              '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden ' +
              'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:[outline-offset:-2px]'
            }
            onScroll={handleScroll}
          >
            {slides.map((slide, slideIndex) => (
              <div
                key={childKey(slide, slideIndex)}
                role="group"
                aria-roledescription="slide"
                aria-label={nameSlide(slideIndex + 1, count)}
                // Deliberately *not* `aria-hidden` when off-screen. A slide can
                // hold a link or a button, and an `aria-hidden` subtree that is
                // still in the tab order is the exact shape of the bug where a
                // keyboard reader lands somewhere their screen reader refuses to
                // describe. The strip is scrollable, so everything in it is
                // genuinely reachable — hiding it would be a lie.
                className="w-full shrink-0 grow-0 basis-full snap-start"
                style={
                  slideIndex === initialIndex && initialIndex > 0
                    ? ({ scrollInitialTarget: 'nearest' } as React.CSSProperties)
                    : undefined
                }
              >
                {slide}
              </div>
            ))}
          </div>

          {arrows && count > 1 ? (
            <div
              className={`pointer-events-none absolute inset-y-0 flex items-center ${arrowInsetClasses[size]}`}
            >
              <IconButton
                variant="solid"
                size={size}
                color={color}
                density={density}
                elevation={1}
                label={previousLabel ?? messages.previous}
                disabled={!loop && atStart}
                // An arrow that runs out because it was pressed keeps the focus,
                // which is also what keeps the blur from restarting the rotation.
                focusableWhenDisabled
                className="pointer-events-auto"
                // Drawn pointing down and turned, which is the one allowance the
                // no-transform rule makes — and turned the other way under RTL,
                // where "previous" is on the other side of the frame.
                icon={
                  <span className="flex items-center rotate-90 rtl:-rotate-90">
                    <ChevronIcon />
                  </span>
                }
                onClick={() => go(index - 1)}
              />
              <span className="flex-1" />
              <IconButton
                variant="solid"
                size={size}
                color={color}
                density={density}
                elevation={1}
                label={nextLabel ?? messages.next}
                disabled={!loop && atEnd}
                focusableWhenDisabled
                className="pointer-events-auto"
                icon={
                  <span className="flex items-center -rotate-90 rtl:rotate-90">
                    <ChevronIcon />
                  </span>
                }
                onClick={() => go(index + 1)}
              />
            </div>
          ) : null}
        </div>

        {rotates || showDots ? (
          /*
           * Three columns rather than a centred row, so the dots stay in the
           * middle of the carousel whether or not there is a control beside
           * them. A `justify-center` row would centre the pair, which moves
           * every dot the moment `autoPlay` is turned on.
           */
          <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center pt-2">
            <span className="flex justify-start">
              {rotates ? (
                /*
                 * Quiet rather than solid: out here it is among the dots rather
                 * than over a photograph, and a third filled circle in a row of
                 * indicators would read as the loudest thing under the frame.
                 *
                 * It sits after the strip in the tab order, which is a cost and
                 * a small one — focus anywhere inside a carousel already stops
                 * it, so a reader on a keyboard never watches it move on the way
                 * here. What it buys is the two readers who have no other way to
                 * stop it: neither a phone nor a magnifier can hover, and both
                 * can see a button that is never over the picture.
                 */
                <IconButton
                  variant="text"
                  size={size}
                  color={color}
                  density={density}
                  label={stopped ? (playLabel ?? messages.play) : (pauseLabel ?? messages.pause)}
                  icon={stopped ? <PlayIcon /> : <PauseIcon />}
                  onClick={() => setStopped((was) => !was)}
                />
              ) : null}
            </span>

            <span
              className={`flex items-center ${dotClasses[size].gap}`}
              style={{ '--n-hit-gap': dotGapValues[size] } as React.CSSProperties}
            >
              {showDots
                ? slides.map((_, dotIndex) => (
                    <button
                      key={dotIndex}
                      type="button"
                      aria-label={nameSlide(dotIndex + 1, count)}
                      aria-current={dotIndex === index ? 'true' : undefined}
                      className={
                        // A dot is 6px and a finger is not: it is pressed at 24px
                        // high and across the gaps either side of it.
                        'neba-hit-row relative cursor-pointer rounded-full ' +
                        // Width and colour, never a transform: the current dot grows
                        // along the row instead of scaling, so nothing beside it moves.
                        '[transition-property:width,background-color] ' +
                        '[transition-duration:var(--neba-duration)] ' +
                        '[transition-timing-function:var(--neba-ease)] ' +
                        'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2 ' +
                        (dotIndex === index
                          ? `${dotClasses[size].current} bg-(--n-accent)`
                          : `${dotClasses[size].rest} bg-(--n-line-hover) hover:bg-(--n-accent)`)
                      }
                      onClick={() => go(dotIndex)}
                    />
                  ))
                : null}
            </span>

            <span />
          </div>
        ) : null}

        {/* Where the reader is, as a sentence rather than as a highlighted dot.
          Silent while the carousel is advancing on its own: a live region that
          says a new slide's name every five seconds is what makes a screen
          reader unusable on a page that has one. Stopping it is what turns the
          announcements back on, since from then on the only thing that moves
          the strip is the reader. */}
        {/* Quiet only while the strip is actually turning on its own, which is
            when an announcement per slide would talk over the reader. Held by
            the focus, a slide changes because the reader pressed an arrow, and
            that is the one change they need to hear. */}
        <span
          className={srOnlyClasses}
          aria-live={rotates && !stopped && !paused ? 'off' : 'polite'}
        >
          {count > 0 ? nameSlide(index + 1, count) : ''}
        </span>
      </div>
    );
  }
);
