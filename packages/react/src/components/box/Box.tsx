'use client';

import * as React from 'react';
import { useRender } from '@base-ui/react/use-render';
import { transitionProps } from '../../internal/animate.js';
import {
  cx,
  radiusClasses,
  surfaceClasses,
  surfaceSlots,
  transitionClasses
} from '../../internal/styles.js';
import type {
  NebaDensity,
  NebaElevation,
  NebaSize,
  NebaStyleProps,
  NebaTransition
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

export interface BoxProps
  extends NebaStyleProps, Omit<React.ComponentPropsWithoutRef<'div'>, 'color'> {
  /**
   * Drop shadow depth. `0` (the default) is flat — the acrylic edge is what
   * separates the box from the page. Raise it only for a surface that genuinely
   * floats above the content around it.
   * @default 0
   */
  elevation?: NebaElevation;
  /**
   * Inner padding, on the `size`/`density` scale below. Turn it off for
   * full-bleed content — an image, a table, a list that draws its own rows.
   * @default true
   */
  padded?: boolean;
  /**
   * An entrance animation, run once on mount: `transition="fade"`, or an object
   * for the details. For a trigger, a replay or anything under your own
   * control, wrap the Box in an `Animate*` component instead.
   */
  transition?: NebaTransition;
  /**
   * Renders something other than a `<div>`: `render={<section />}`,
   * `render={<li />}`, or a function for full control. Base UI's own escape
   * hatch, so it behaves the same here as on every Base UI primitive.
   */
  render?: useRender.RenderProp;
  children?: React.ReactNode;
}

/**
 * Corner radius, and nothing else.
 *
 * Unlike every other component in the library, `size` here does **not** set a
 * height or a type scale. A box is as tall as what it holds, and its children
 * bring their own typography — a container that reset the type scale would make
 * the same paragraph render at two sizes depending on what it was wrapped in.
 * So `size` on a Box means the size of the *sheet*: its radius and its padding.
 */
const sizeClasses: Record<NebaSize, string> = radiusClasses;

/**
 * The same two density tracks as Button, applied on both axes rather than
 * horizontally only: a control has a fixed height that its vertical padding
 * would fight, and a box does not.
 *
 * The per-axis tables are the same numbers split apart, for Card — which turns
 * this padding off and re-applies it section by section so its dividers can run
 * the full width of the sheet. They live here so the two can never drift.
 */
export const boxPaddingClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'p-2', sm: 'p-3', md: 'p-4', lg: 'p-5', xl: 'p-6' },
  compact: { xs: 'p-1.5', sm: 'p-2', md: 'p-2.5', lg: 'p-3', xl: 'p-4' }
};

export const boxPaddingXClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'px-2', sm: 'px-3', md: 'px-4', lg: 'px-5', xl: 'px-6' },
  compact: { xs: 'px-1.5', sm: 'px-2', md: 'px-2.5', lg: 'px-3', xl: 'px-4' }
};

export const boxPaddingYClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'py-2', sm: 'py-3', md: 'py-4', lg: 'py-5', xl: 'py-6' },
  compact: { xs: 'py-1.5', sm: 'py-2', md: 'py-2.5', lg: 'py-3', xl: 'py-4' }
};

/**
 * The same ladder as lengths, for the one thing a class cannot do with it: add
 * a screen inset to it. The inline and the block ladders are one ladder, so it
 * serves both. Keep the three in step.
 */
export const boxPaddingValues: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: '0.5rem', sm: '0.75rem', md: '1rem', lg: '1.25rem', xl: '1.5rem' },
  compact: { xs: '0.375rem', sm: '0.5rem', md: '0.625rem', lg: '0.75rem', xl: '1rem' }
};

// The same property list and durations as the controls, so a box whose color
// or elevation changes settles at the house pace. There is no `:active`
// override because a box is not pressed — it holds things that are.
const baseClasses = `block ${transitionClasses}`;

/**
 * The variants say the same three things they say on Button — filled, hairline,
 * bare — with the deviation TextField already makes: `solid` does not flood the
 * surface with `--n-fill`.
 *
 * What a box holds is other people's content, and it arrives with its own
 * colors: body text, links, buttons, fields. On an accent fill every one of
 * them would need an on-fill treatment of its own, which is the opposite of
 * what a container is for.
 *
 * So the sheet is not dyed at all — `--n-panel` is the *undyed* acrylic, and
 * `solid` is that same sheet at a higher opacity rather than a stronger tint.
 * What separates the two variants is how much light the sheet holds and whether
 * it carries a hairline; the color family stays in the edge.
 */
const variantClasses: Record<NonNullable<NebaStyleProps['variant']>, string> = {
  solid:
    `${surfaceClasses} ` +
    'text-(--neba-fg) bg-(--n-panel-hover) ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-solid)]',
  outline:
    `${surfaceClasses} ` +
    'border text-(--neba-fg) bg-(--n-panel) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)]',
  // Grouping only — no surface to catch the light on, and so nothing to cast a
  // shadow either. `elevation` is deliberately ignored rather than drawing a
  // shadow around an invisible rectangle.
  text: 'text-(--neba-fg) bg-transparent'
};

/**
 * A sheet of acrylic with content on it. The plainest surface in the library:
 * it groups things, and that is all it does.
 *
 * Everything structural — a title, a footer, dividers — belongs to Card, which
 * is a Box with those sections laid out on it.
 *
 * `surfaceSlots` is the undyed slot set: the panel ladder points at the neutral
 * `--neba-panel*` steps rather than at the family's own, which is what keeps a
 * container's surface white. `color` reaches the hairline and the accent, and
 * stops there.
 */
export const Box = React.forwardRef<HTMLDivElement, BoxProps>(function Box(rawProps, ref) {
  const {
    variant = 'outline',
    size = 'md',
    color = 'primary',
    density = 'default',
    elevation = 0,
    padded = true,
    transition,
    render,
    className,
    style,
    children,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'density', 'variant']);

  const animation = transitionProps(transition);

  const classNames = cx(
    baseClasses,
    sizeClasses[size],
    padded ? boxPaddingClasses[density][size] : '',
    variantClasses[variant],
    animation.className,
    className ?? ''
  );

  return useRender({
    render,
    ref,
    props: {
      className: classNames,
      style: { ...surfaceSlots(color, elevation), ...animation.style, ...style },
      children,
      ...props
    }
  });
});
