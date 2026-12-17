'use client';

import * as React from 'react';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { Popover as BaseUIPopover } from '@base-ui/react/popover';
import { Button } from '../button/Button.js';
import { boxPaddingXClasses, boxPaddingYClasses } from '../box/Box.js';
import { actionMessages, fillMessage, stepsMessages, useMessages } from '../../internal/i18n.js';
import { CloseIcon } from '../../internal/icons.js';
import { queryMatches, reducedMotionQuery } from '../../internal/media.js';
import { observeResize } from '../../internal/observe.js';
import {
  cx,
  hasContent,
  metaTextClasses,
  popupFadeClasses,
  radiusClasses,
  sheetBodyClasses,
  sheetCloseClasses,
  sheetHeaderGapClasses,
  sheetSectionGapClasses,
  sheetTitleClasses,
  srOnlyClasses,
  surfaceClasses,
  surfaceSlots
} from '../../internal/styles.js';
import type { NebaAlign, NebaSide, NebaSize, NebaSlots, NebaStyleProps } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

/** One stop on the tour. */
export interface TourStep {
  /**
   * A CSS selector for what this step is about. Left out, the step is centred
   * over the page with nothing cut out of the scrim — which is what a welcome
   * step and a closing step are.
   */
  target?: string;
  /** The step's heading. */
  title?: React.ReactNode;
  /** What it says. */
  content?: React.ReactNode;
  /** Which edge of the target the card sits on. @default 'bottom' */
  side?: NebaSide;
  /** Where along that edge. @default 'center' */
  align?: NebaAlign;
  /**
   * How far the cut-out is inflated past the target, in pixels. A control with
   * a focus ring wants a couple; a whole panel wants none.
   * @default 6
   */
  padding?: number;
}

/**
 * The parts a Tour draws around its card.
 *
 * `className` is the card — the popup the steps are written on — and `mask` is
 * the dimming behind it, which is a sibling of the popup rather than a
 * descendant and so has no other way in.
 */
export type TourSlot = 'mask' | 'title' | 'description' | 'close' | 'footer';

export interface TourProps extends Pick<NebaStyleProps, 'size' | 'color' | 'density'> {
  /** The stops, in order. */
  steps: readonly TourStep[];
  /** Whether the tour is running. Use with `onOpenChange` for a controlled one. */
  open?: boolean;
  /** Whether it starts running, for an uncontrolled one. @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which stop, from `0`. Use with `onStepChange` for a controlled one. */
  step?: number;
  /** Which one it starts on. @default 0 */
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Called when the last step's button is pressed, before the tour closes. */
  onFinish?: () => void;
  /**
   * Dims the page and cuts the target out of the dimming. Off, the card is the
   * only thing the tour draws.
   * @default true
   */
  mask?: boolean;
  /** Draws the Skip button beside the counter. @default true */
  skippable?: boolean;
  /** Whether Escape ends the tour. @default true */
  dismissible?: boolean;
  /** Scrolls each target into view as the tour reaches it. @default true */
  scrollIntoView?: boolean;
  /**
   * Which language the buttons and the counter are written in — a BCP 47 tag
   * such as `ko`, `pt-BR` or `zh-Hant`. Unsupported tags fall back to English.
   */
  locale?: string;
  /** The Previous button. Defaults to the `locale`'s word. */
  previousLabel?: React.ReactNode;
  /** The Next button. */
  nextLabel?: React.ReactNode;
  /** What Next becomes on the last step. */
  doneLabel?: React.ReactNode;
  /** The Skip button. */
  skipLabel?: React.ReactNode;
  /** Accessible name of the × that ends the tour. Defaults to the `locale`'s word. */
  closeLabel?: string;
  /** Class names for the card. */
  className?: string;
  /**
   * Class names for the parts around it. `className` is the card, so the
   * dimming behind it is `classNames.mask`.
   */
  classNames?: NebaSlots<TourSlot>;
}

/** The card. The same frosted sheet a Popover draws, at the same elevation. */
const popupClasses =
  surfaceClasses +
  ' relative flex flex-col ' +
  'border text-(--neba-fg) bg-(--n-panel-press) ' +
  '[border-color:var(--n-line)] ' +
  '[box-shadow:var(--neba-shadow-3),var(--neba-plate-glass)] ' +
  '[outline:none] ' +
  popupFadeClasses;

const maxWidthClasses: Record<NebaSize, string> = {
  xs: 'max-w-56',
  sm: 'max-w-64',
  md: 'max-w-80',
  lg: 'max-w-96',
  xl: 'max-w-lg'
};

/** The size the buttons on the card take, one rung under the card's own. */
const buttonSizes: Record<NebaSize, NebaSize> = {
  xs: 'xs',
  sm: 'xs',
  md: 'sm',
  lg: 'sm',
  xl: 'md'
};

/** Where the target is, in viewport coordinates. */
interface Spot {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * The element a step points at, or `null` when there is none.
 *
 * `querySelector` throws on a selector it cannot parse — an id that starts with
 * a digit, or one React 18's `useId` made — and it would throw inside an effect,
 * where nothing catches it and the whole tree unmounts. A step whose target
 * cannot be found is already a step the tour knows how to draw.
 */
function findTarget(selector: string): Element | null {
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

/**
 * What a step with nothing to point at hangs its card from: a point at the
 * middle of the window, read again whenever the positioner asks.
 *
 * With no anchor at all Base UI has nothing to measure, so it never places the
 * card and leaves it transparent; and an anchor of `null` after a step that had
 * one leaves the card beside the old target. The card is pulled back up by half
 * its own height (`centredOffset`), so it is centred on the point rather than
 * hanging below it.
 */
const viewportCentre = {
  getBoundingClientRect: () => new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 0, 0)
};

const centredOffset = ({ positioner }: { positioner: { height: number } }) =>
  -positioner.height / 2;

/**
 * The dimming, with a hole in it.
 *
 * One element the size of the target carrying a shadow far larger than any
 * screen, rather than four rectangles around it: the corners of a four-piece
 * scrim never quite meet, and the seams show as hairlines across the page the
 * moment the dimming is anything but opaque.
 *
 * `pointer-events: none` throughout. A tour that blocked the page would be a
 * modal dialog wearing a cut-out, and the whole point of the cut-out is that
 * the thing it is pointing at can still be used.
 *
 * The hole is pinned to the corner of the window and moved on `translate`,
 * never on `top` and `left`. It follows its target on every frame the page
 * scrolls, and a box moved by a layout property is a layout shift the browser
 * reports on each of those frames: a scroll of a second and a half under an
 * open tour added 0.73 to a page's CLS, from this element alone. Its size is
 * still `width` and `height`, which change once a step and move nothing.
 */
function Mask({
  spot,
  radius,
  className
}: {
  spot: Spot | null;
  radius: number;
  className?: string;
}) {
  // The popover's backdrop, so it arrives and leaves with the card on the same
  // fade rather than appearing at once under a card that is still fading in.
  return (
    <BaseUIPopover.Backdrop
      aria-hidden="true"
      className={cx(
        'pointer-events-none fixed z-40',
        spot === null
          ? 'inset-0 bg-(--neba-scrim)'
          : 'top-0 left-0 [box-shadow:0_0_0_9999px_var(--neba-scrim)]',
        popupFadeClasses,
        className
      )}
      style={
        spot === null
          ? undefined
          : {
              translate: `${spot.left}px ${spot.top}px`,
              width: spot.width,
              height: spot.height,
              borderRadius: radius
            }
      }
    />
  );
}

/**
 * A guided walk over a page that already exists — the three things a new reader
 * has to be shown once, pointed at where they actually are.
 *
 * It is [HowToSteps](../surfaces/how-to-steps) turned inside out. That component
 * puts the instructions *in* the page and the reader follows them; this one
 * leaves the page as it is and stands over it. The steps are therefore given by
 * selector rather than as content: what a tour is about is already on screen,
 * and describing it a second time inside the card would be two copies to keep
 * in step.
 *
 * The dimming never takes the pointer. A reader can use the control being
 * pointed at while the card is up, which is the difference between a tour and a
 * sequence of dialogs.
 */
export function Tour(rawProps: TourProps) {
  const {
    steps,
    open,
    defaultOpen = false,
    onOpenChange,
    step,
    defaultStep = 0,
    onStepChange,
    onFinish,
    mask = true,
    skippable = true,
    dismissible = true,
    scrollIntoView = true,
    locale,
    previousLabel,
    nextLabel,
    doneLabel,
    skipLabel,
    closeLabel,
    size = 'md',
    color = 'primary',
    density = 'default',
    className,
    classNames
  } = useStyleDefaults(rawProps, ['size', 'density', 'locale']);

  const messages = useMessages(stepsMessages, locale);
  const actions = useMessages(actionMessages, locale);

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [uncontrolledStep, setUncontrolledStep] = React.useState(defaultStep);

  const running = open ?? uncontrolledOpen;
  const index = Math.min(step ?? uncontrolledStep, Math.max(0, steps.length - 1));
  const current = steps[index];

  /**
   * The measurement, tagged with the selector it belongs to.
   *
   * Tagged rather than bare, because the step changes a frame before the effect
   * re-measures: an untagged rect would draw the *last* step's hole around the
   * next step's card for one paint, which is exactly the flicker the tour is
   * supposed to be too calm for.
   */
  const [measured, setMeasured] = React.useState<{ selector: string; spot: Spot } | null>(null);

  const setOpen = (next: boolean) => {
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const goTo = (next: number) => {
    if (step === undefined) setUncontrolledStep(next);
    onStepChange?.(next);
  };

  /*
   * Previous is not on the first step, so going back to it takes away the
   * button that held the focus, and the focus fell to the page. Next is where
   * it goes instead, once the step has been drawn.
   */
  const previousRef = React.useRef<HTMLButtonElement | null>(null);
  const nextRef = React.useRef<HTMLButtonElement | null>(null);
  const handOver = React.useRef(false);

  const goBack = (next: number) => {
    handOver.current = next === 0 && document.activeElement === previousRef.current;
    goTo(next);
  };

  useLayoutEffectOnClient(() => {
    if (handOver.current) {
      handOver.current = false;
      nextRef.current?.focus();
    }
  }, [index]);

  /**
   * The element the card is anchored to, found again whenever the step changes.
   *
   * An element rather than a getter: Base UI reads a getter once, when the popup
   * mounts, and the popup stays mounted from one step to the next — so a getter
   * left the card beside the first step's target while the hole moved on. It is
   * found in a layout effect because a target rendered in the same commit as the
   * tour is not in the document yet while the tour renders.
   */
  const [anchor, setAnchor] = React.useState<Element | typeof viewportCentre | null>(null);

  useLayoutEffectOnClient(() => {
    const selector = current?.target;

    // The page is the external system: the target is read out of a document
    // React does not own, once per step rather than on every render. A step
    // whose target is not on the page is centred, as one with none is.
    setAnchor(running ? ((selector ? findTarget(selector) : null) ?? viewportCentre) : null);
  }, [running, current?.target]);

  const centred = anchor === viewportCentre;

  /**
   * Where the current target is, re-read on anything that could move it.
   *
   * A tour runs over a live page: something below can load, an image can arrive,
   * the window can be resized, and the hole would be left over a piece of empty
   * background. The scroll listener is what makes the cut-out follow rather than
   * pinning the page — because the page is not pinned.
   */
  React.useEffect(() => {
    const selector = current?.target;

    if (!running || !selector) return undefined;

    const target = findTarget(selector);

    if (!(target instanceof HTMLElement)) return undefined;

    if (scrollIntoView) {
      target.scrollIntoView({
        block: 'center',
        inline: 'nearest',
        // A page gliding under the reader is motion; a reduced-motion
        // preference gets the jump instead.
        behavior: queryMatches(reducedMotionQuery) ? 'auto' : 'smooth'
      });
    }

    const pad = current?.padding ?? 6;
    let frame = 0;

    const read = () => {
      frame = 0;
      const rect = target.getBoundingClientRect();
      const spot = {
        top: rect.top - pad,
        left: rect.left - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2
      };

      // The scroll listener is on the whole page, so most frames it answers are
      // a scroll somewhere that did not move the target. Handing React the same
      // numbers in a new object would re-render the tour for each of them.
      setMeasured((previous) =>
        previous?.selector === selector &&
        previous.spot.top === spot.top &&
        previous.spot.left === spot.left &&
        previous.spot.width === spot.width &&
        previous.spot.height === spot.height
          ? previous
          : { selector, spot }
      );
    };

    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(read);
    };

    read();

    const stopObserving = observeResize(target, schedule);

    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      stopObserving();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [running, current?.target, current?.padding, scrollIntoView]);

  if (steps.length === 0) return null;

  const spot =
    running && current?.target && measured?.selector === current.target ? measured.spot : null;

  const first = index === 0;
  const last = index === steps.length - 1;

  const finish = () => {
    onFinish?.();
    setOpen(false);
  };

  const insetX = boxPaddingXClasses[density][size];
  const insetY = boxPaddingYClasses[density][size];
  const buttonSize = buttonSizes[size];
  const hasHeader = hasContent(current?.title) || hasContent(current?.content);

  return (
    <BaseUIPopover.Root
      open={running}
      onOpenChange={(next, details) => {
        if (!next && !dismissible && details.reason === 'escape-key') {
          details.cancel();
          return;
        }
        // Using the page is exactly what a tour is meant to allow, so neither a
        // press outside the card nor the focus leaving it ends one. Only Escape
        // and the card's own buttons do.
        if (!next && (details.reason === 'outside-press' || details.reason === 'focus-out')) {
          details.cancel();
          return;
        }
        setOpen(next);
      }}
    >
      <BaseUIPopover.Portal>
        {/* In the portal with the card. Left where the Tour sits, a `fixed`
            dim inside a Card with a `backdrop-filter` is fixed to that card
            instead of the window, so it dimmed only the card and cut its hole
            in the wrong place. */}
        {mask ? <Mask spot={spot} radius={spot ? 8 : 0} className={classNames?.mask} /> : null}

        <BaseUIPopover.Positioner
          className="neba-portal z-(--neba-z-portal) [outline:none]"
          side={centred ? 'bottom' : (current?.side ?? 'bottom')}
          align={centred ? 'center' : (current?.align ?? 'center')}
          sideOffset={centred ? centredOffset : 10}
          collisionPadding={12}
          anchor={anchor}
        >
          <BaseUIPopover.Popup
            className={cx(
              popupClasses,
              radiusClasses[size],
              sheetBodyClasses[size],
              sheetSectionGapClasses[size],
              maxWidthClasses[size],
              insetX,
              insetY,
              className
            )}
            style={surfaceSlots(color, 3)}
          >
            {/* Next rewrites the title, the words and the counter in place, and
                the focus stays on Next — so a screen reader was told nothing
                had changed. The first sentence is here as the popup mounts and
                is not announced; the next one is. */}
            <span className={srOnlyClasses} aria-live="polite">
              {typeof current?.title === 'string'
                ? fillMessage(messages.step, { index: String(index + 1), title: current.title })
                : fillMessage(messages.position, {
                    index: String(index + 1),
                    total: String(steps.length)
                  })}
            </span>

            {hasHeader ? (
              <div className="flex items-start gap-3">
                <div className={`flex min-w-0 flex-1 flex-col ${sheetHeaderGapClasses[size]}`}>
                  {hasContent(current?.title) ? (
                    <BaseUIPopover.Title
                      className={cx(
                        'm-0 font-semibold',
                        sheetTitleClasses[size],
                        classNames?.title
                      )}
                    >
                      {current?.title}
                    </BaseUIPopover.Title>
                  ) : null}
                  {hasContent(current?.content) ? (
                    <BaseUIPopover.Description
                      className={cx('m-0 min-w-0', classNames?.description)}
                    >
                      {current?.content}
                    </BaseUIPopover.Description>
                  ) : null}
                </div>

                {dismissible ? (
                  <button
                    type="button"
                    aria-label={closeLabel ?? actions.close}
                    onClick={() => setOpen(false)}
                    className={cx(sheetCloseClasses, classNames?.close)}
                  >
                    <CloseIcon />
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className={cx('flex items-center gap-2', classNames?.footer)}>
              <span
                className={`shrink-0 tabular-nums text-(--neba-muted-fg) ${metaTextClasses[size]}`}
              >
                {fillMessage(messages.position, {
                  index: String(index + 1),
                  total: String(steps.length)
                })}
              </span>

              <div className="ms-auto flex items-center gap-2">
                {skippable && !last ? (
                  <Button
                    size={buttonSize}
                    variant="text"
                    color="secondary"
                    onClick={() => setOpen(false)}
                  >
                    {skipLabel ?? messages.skip}
                  </Button>
                ) : null}
                {!first ? (
                  <Button
                    ref={previousRef}
                    size={buttonSize}
                    variant="outline"
                    color={color}
                    onClick={() => goBack(index - 1)}
                  >
                    {previousLabel ?? messages.previous}
                  </Button>
                ) : null}
                <Button
                  ref={nextRef}
                  size={buttonSize}
                  color={color}
                  onClick={() => (last ? finish() : goTo(index + 1))}
                >
                  {last ? (doneLabel ?? messages.done) : (nextLabel ?? messages.next)}
                </Button>
              </div>
            </div>
          </BaseUIPopover.Popup>
        </BaseUIPopover.Positioner>
      </BaseUIPopover.Portal>
    </BaseUIPopover.Root>
  );
}
