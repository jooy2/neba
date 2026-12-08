'use client';

import * as React from 'react';
import { Tooltip as BaseUITooltip } from '@base-ui/react/tooltip';
import {
  controlSlots,
  cx,
  metaTextClasses,
  paddingXClasses,
  popupFadeClasses,
  radiusClasses,
  surfaceClasses
} from '../../internal/styles.js';
import type { NebaAlign, NebaSide, NebaSize, NebaStyleProps } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

export interface TooltipProps
  extends
    Pick<NebaStyleProps, 'size' | 'color' | 'density'>,
    Omit<React.ComponentPropsWithoutRef<'div'>, 'color' | 'content' | 'children'> {
  /**
   * What the tooltip says.
   *
   * A short phrase. A tooltip is not a container — it cannot be reached by a
   * pointer on a touch screen, it disappears the moment attention moves, and
   * anything inside it that could be clicked cannot be. Content that needs
   * either of those is a Popover's job, not this one.
   */
  content: React.ReactNode;
  /**
   * The element the tooltip hangs off. Exactly one element, which must accept a
   * ref and spread props — every Neba component does.
   */
  children: React.ReactElement;
  /**
   * Which edge of the trigger it appears on. May flip to the opposite side when
   * there is no room, which is Base UI's doing and is the right behaviour.
   * @default 'top'
   */
  side?: NebaSide;
  /** Where it sits along that edge. @default 'center' */
  align?: NebaAlign;
  /** Distance from the trigger, in pixels. @default 6 */
  sideOffset?: number;
  /**
   * How long the pointer has to rest before it opens, in milliseconds. A
   * tooltip that makes the reader wait is one they move on before seeing, so
   * it opens at once unless this or a `TooltipProvider` says otherwise.
   * @default 0
   */
  delay?: number;
  /** How long it waits before closing once the pointer leaves. @default 0 */
  closeDelay?: number;
  /** Draws the little wedge pointing at the trigger. @default true */
  arrow?: boolean;
  /** Whether the tooltip is open. Use with `onOpenChange` for a controlled one. */
  open?: boolean;
  /** Whether it starts open, for an uncontrolled one. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Stops the tooltip from opening at all, without disabling the trigger. For
   * the tooltip that only exists while a label is truncated.
   * @default false
   */
  disabled?: boolean;
}

export type TooltipProviderProps = React.ComponentProps<typeof BaseUITooltip.Provider>;

/**
 * The `delay` of the `TooltipProvider` around a tooltip, which is the one a
 * tooltip without its own waits for. Base UI resolves the same thing, but
 * falls back to 600 milliseconds where nothing says, and a tooltip here opens
 * at once; so the provider's value is handed down as well, and a tooltip
 * passes Base UI a number every time.
 */
const ProviderDelayContext = React.createContext<number | undefined>(undefined);

/**
 * Shares one delay across a group of tooltips: once any of them has opened, its
 * neighbours open instantly, and the wait comes back after a pause.
 *
 * Worth wrapping a toolbar in whose tooltips wait. Without it, moving along a
 * row of icon buttons means waiting out the full delay at every stop, which is
 * what makes tooltips feel like they are fighting the pointer.
 */
export function TooltipProvider({ delay, ...props }: TooltipProviderProps) {
  return (
    <ProviderDelayContext.Provider value={delay}>
      <BaseUITooltip.Provider delay={delay} {...props} />
    </ProviderDelayContext.Provider>
  );
}

/**
 * The plate.
 *
 * `solid` and `secondary` by default rather than the frosted panel the popups
 * elsewhere use: a tooltip is read in the half-second it is up, over whatever
 * happens to be behind it, and a translucent sheet is the one surface in the
 * library that cannot promise contrast. So this one is filled.
 *
 * It still floats, so it carries a shadow by default, at level 3 — the same as
 * the Select popup, for the same reason.
 */
const popupClasses =
  surfaceClasses +
  ' max-w-64 text-(--n-on-solid) bg-(--n-fill) ' +
  '[box-shadow:var(--neba-shadow-3),var(--neba-plate-solid)] ' +
  '[outline:none] ' +
  popupFadeClasses +
  // Base UI sets this while the pointer is moving between grouped tooltips.
  // Fading in a tooltip that is meant to appear instantly is worse than not
  // fading at all — it reads as lag.
  ' data-[instant]:[transition-duration:0ms]';

/** A row's vertical padding, against the horizontal track `paddingXClasses` sets. */
const paddingYClasses: Record<NebaSize, string> = {
  xs: 'py-0.5',
  sm: 'py-0.5',
  md: 'py-1',
  lg: 'py-1.5',
  xl: 'py-2'
};

/** The wedge, at roughly a third of the plate's corner radius per step. */
const arrowSizes: Record<NebaSize, number> = {
  xs: 6,
  sm: 7,
  md: 8,
  lg: 9,
  xl: 10
};

/**
 * A short label that appears when the pointer rests on something.
 *
 * The whole component is a wrapper: `<Tooltip content="Copy"><Button …/></Tooltip>`.
 * Base UI's Trigger merges itself onto the child rather than rendering a box of
 * its own, so the tooltip adds no element to the layout and the child stays
 * whatever it was — a button, a chip, a truncated cell.
 *
 * Base UI owns the parts that are genuinely hard: the delay and the group
 * timeout, opening on focus but not on a focus that came from a click, closing
 * on Escape, and keeping the popup off the edges of the window.
 *
 * The one thing it deliberately leaves open is the part that makes a tooltip
 * mean anything to a screen reader — `role="tooltip"` on the plate and an
 * `aria-describedby` pointing at it from the trigger — because a popup can be
 * many things and only the caller knows which. Here it is always a tooltip, so
 * this component wires both, and drops the reference while it is closed rather
 * than pointing at an element that is not in the document.
 */
export function Tooltip(rawProps: TooltipProps) {
  const {
    content,
    children,
    size = 'sm',
    // A tooltip is a note about something else, never the thing itself, so the
    // neutral family is the honest default. A red tooltip on a delete button
    // would be saying something the tooltip does not know.
    color = 'secondary',
    density = 'default',
    side = 'top',
    align = 'center',
    sideOffset = 6,
    delay,
    closeDelay,
    arrow = true,
    open,
    defaultOpen,
    onOpenChange,
    disabled = false,
    className,
    style,
    id,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'density']);

  const providerDelay = React.useContext(ProviderDelayContext);
  const arrowSize = arrowSizes[size];
  // The caller's own `id` when there is one. Left in the spread, it replaced
  // this one on the popup and left the trigger described by an element that
  // did not exist.
  const generatedId = React.useId();
  const popupId = id ?? generatedId;

  // Mirrored rather than owned: `open` still drives a controlled tooltip and
  // Base UI still drives an uncontrolled one. This copy exists only so the
  // trigger knows whether the plate it describes is on the page yet.
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false);
  const isOpen = open ?? uncontrolledOpen;

  return (
    <BaseUITooltip.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => {
        // Only when nothing else is deciding. `isOpen` reads the prop when
        // there is one, so writing here as well was a render of the whole
        // tooltip for a value nothing would ever look at.
        if (open === undefined) {
          setUncontrolledOpen(next);
        }

        onOpenChange?.(next);
      }}
    >
      <BaseUITooltip.Trigger
        render={children}
        delay={delay ?? providerDelay ?? 0}
        closeDelay={closeDelay}
        disabled={disabled}
        aria-describedby={isOpen ? popupId : undefined}
      />

      <BaseUITooltip.Portal>
        {/* `neba-portal` is a hook, not a style: a portalled popup leaves the
            subtree a host may have scoped its CSS reset to. */}
        <BaseUITooltip.Positioner
          className="neba-portal z-(--neba-z-portal) [outline:none]"
          side={side}
          align={align}
          sideOffset={sideOffset}
        >
          <BaseUITooltip.Popup
            id={popupId}
            role="tooltip"
            className={cx(
              popupClasses,
              radiusClasses[size],
              paddingXClasses[density][size],
              paddingYClasses[size],
              metaTextClasses[size],
              className ?? ''
            )}
            style={{ ...controlSlots(color, 3, 'solid'), ...style }}
            {...props}
          >
            {arrow ? (
              <BaseUITooltip.Arrow
                // Base UI positions the arrow and reports which side it ended
                // up on. The wedge is drawn pointing down and turned to match —
                // a rotation of a glyph, which is the same allowance the Select
                // chevron takes. Nothing with text in it moves.
                className={
                  'data-[side=top]:bottom-[-1px] ' +
                  'data-[side=bottom]:top-[-1px] data-[side=bottom]:rotate-180 ' +
                  'data-[side=left]:right-[-1px] data-[side=left]:-rotate-90 ' +
                  'data-[side=right]:left-[-1px] data-[side=right]:rotate-90'
                }
              >
                <svg
                  width={arrowSize}
                  height={arrowSize / 2}
                  viewBox="0 0 10 5"
                  aria-hidden="true"
                  className="block"
                >
                  <path d="M0 0h10L5 5z" fill="var(--n-fill)" />
                </svg>
              </BaseUITooltip.Arrow>
            ) : null}
            {content}
          </BaseUITooltip.Popup>
        </BaseUITooltip.Positioner>
      </BaseUITooltip.Portal>
    </BaseUITooltip.Root>
  );
}
