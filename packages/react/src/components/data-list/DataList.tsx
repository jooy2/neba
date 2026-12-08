'use client';

import * as React from 'react';
import {
  controlTextLeadingClasses,
  hasContent,
  metaTextClasses,
  toLength
} from '../../internal/styles.js';
import type { NebaDensity, NebaOrientation, NebaSize } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

/**
 * What a row inherits from the list around it.
 *
 * Local rather than in `internal/`, because only these two components exist and
 * a row is meaningless outside its list — unlike a Button, which is a component
 * in its own right that a ButtonGroup happens to contain.
 */
interface DataListContextValue {
  size: NebaSize;
  density: NebaDensity;
  orientation: NebaOrientation;
  dividers: boolean;
}

const DataListContext = React.createContext<DataListContextValue>({
  size: 'md',
  density: 'default',
  orientation: 'horizontal',
  dividers: false
});

export interface DataListProps extends Omit<React.ComponentPropsWithoutRef<'dl'>, 'color'> {
  /**
   * Where the label sits.
   *
   * - `horizontal` — beside the value, in a column of its own. The default, and
   *   the shape a details panel takes.
   * - `vertical` — above it. For a narrow column, and for values long enough
   *   that a label beside them would leave most of the row empty.
   * @default 'horizontal'
   */
  orientation?: NebaOrientation;
  /**
   * How wide the label column is when `horizontal`. A number of pixels or any
   * CSS length. Left out, it is as wide as the widest label, up to half the
   * list — which keeps every value in the list starting at the same place, and
   * wraps a long label rather than pushing the values off a narrow screen.
   */
  labelWidth?: number | string;
  /** Draws a hairline between the rows. @default false */
  dividers?: boolean;
  /** @default 'md' */
  size?: NebaSize;
  /** Changes the gaps between rows and columns, and nothing else. @default 'default' */
  density?: NebaDensity;
  /** The rows. */
  children?: React.ReactNode;
}

export interface DataListItemProps {
  /** What the value is called. */
  label: React.ReactNode;
  /** The value. A node, so a Chip, a link or a piece of code all fit. */
  children?: React.ReactNode;
}

/** Between the label and the value across the row. */
const columnGapClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'gap-x-3', sm: 'gap-x-4', md: 'gap-x-5', lg: 'gap-x-6', xl: 'gap-x-8' },
  compact: { xs: 'gap-x-2', sm: 'gap-x-2.5', md: 'gap-x-3', lg: 'gap-x-4', xl: 'gap-x-5' }
};

/**
 * And between one pair and the next, in either orientation: across the rows of
 * a horizontal list, and down the pairs of a stacked one.
 */
const rowGapClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: 'gap-y-2', sm: 'gap-y-2.5', md: 'gap-y-3', lg: 'gap-y-3.5', xl: 'gap-y-4' },
  compact: { xs: 'gap-y-1', sm: 'gap-y-1.5', md: 'gap-y-2', lg: 'gap-y-2', xl: 'gap-y-2.5' }
};

/**
 * The hairline above every pair but the first, with as much room under it as
 * the gap above it.
 *
 * It is drawn by the `<div>` a pair is wrapped in, which spans the whole row.
 * It used to be a border on the `<dt>` and another on the `<dd>`, which broke
 * at the column gap, and since the two are lined up on their baselines rather
 * than their tops, the two halves sat at different heights.
 */
const ruleClasses: Record<NebaDensity, Record<NebaSize, string>> = {
  default: {
    xs: 'not-first:border-t not-first:pt-2',
    sm: 'not-first:border-t not-first:pt-2.5',
    md: 'not-first:border-t not-first:pt-3',
    lg: 'not-first:border-t not-first:pt-3.5',
    xl: 'not-first:border-t not-first:pt-4'
  },
  compact: {
    xs: 'not-first:border-t not-first:pt-1',
    sm: 'not-first:border-t not-first:pt-1.5',
    md: 'not-first:border-t not-first:pt-2',
    lg: 'not-first:border-t not-first:pt-2',
    xl: 'not-first:border-t not-first:pt-2.5'
  }
};

/**
 * A pair in a horizontal list: one row of the list's grid.
 *
 * A `<div>` around a `<dt>` and its `<dd>` is valid inside a `<dl>`, but it is a
 * grid item of its own, and its two cells would no longer line up with every
 * other pair's. `subgrid` hands it the list's two columns, so every label still
 * lines up against every other and the row has a box to draw its hairline on.
 * Where `subgrid` is missing the `<div>` takes no box at all, and the `<dt>` and
 * the `<dd>` are the list's grid items as they always were — with no hairline,
 * since `display: contents` draws no border.
 */
const horizontalPairClasses =
  'contents supports-[grid-template-columns:subgrid]:col-span-2 ' +
  'supports-[grid-template-columns:subgrid]:grid ' +
  'supports-[grid-template-columns:subgrid]:grid-cols-subgrid ' +
  'supports-[grid-template-columns:subgrid]:items-baseline';

/**
 * The label's line, which is the value's: the label is a step smaller, and
 * with the page's line height it was a line of its own height beside the
 * value's.
 */
const labelLeadingClasses: Record<NebaSize, string> = {
  xs: 'leading-[0.875rem]',
  sm: 'leading-[1rem]',
  md: 'leading-[1.25rem]',
  lg: 'leading-[1.375rem]',
  xl: 'leading-[1.625rem]'
};

/**
 * One pair: what it is called, and what it is.
 *
 * A `<div>` around a `<dt>` and its `<dd>`, which is the one wrapper a `<dl>`
 * allows. It has no `size` or `density` of its own — those belong to the list.
 */
export function DataListItem({ label, children }: DataListItemProps) {
  const { size, density, orientation, dividers } = React.useContext(DataListContext);

  return (
    <div
      className={
        (orientation === 'vertical' ? 'flex flex-col' : horizontalPairClasses) +
        (dividers ? ` [border-color:var(--neba-border)] ${ruleClasses[density][size]}` : '')
      }
    >
      <dt
        className={
          'min-w-0 text-(--neba-muted-fg) ' +
          metaTextClasses[size] +
          ' ' +
          labelLeadingClasses[size] +
          ' ' +
          (orientation === 'vertical' ? 'mb-0.5' : 'py-px')
        }
      >
        {label}
      </dt>
      {/* A browser gives every `<dd>` a 40px inline-start margin. */}
      <dd className={`m-0 min-w-0 text-(--neba-fg) ${controlTextLeadingClasses[size]}`}>
        {hasContent(children) ? children : null}
      </dd>
    </div>
  );
}

/**
 * A list of things and what they are called — a details panel, a summary of a
 * record, the metadata under a heading.
 *
 * It is a real `<dl>` with real `<dt>`/`<dd>` pairs, which is the whole reason
 * it is a component rather than a two-column [Table](./table): a table is a grid
 * of *rows*, all of the same shape, and a screen reader reads it by walking a
 * grid. This is a set of *pairs*, and each one is read as "label, value" — which
 * is what a details panel actually is.
 *
 * It draws no surface. Put it in a [Card](../surfaces/card) when one is wanted.
 */
export const DataList = React.forwardRef<HTMLDListElement, DataListProps>(
  function DataList(rawProps, ref) {
    const {
      orientation = 'horizontal',
      labelWidth,
      dividers = false,
      size = 'md',
      density = 'default',
      className,
      style,
      children,
      ...props
    } = useStyleDefaults(rawProps, ['size', 'density']);

    const context = React.useMemo(
      () => ({ size, density, orientation, dividers }),
      [size, density, orientation, dividers]
    );

    const width = toLength(labelWidth);

    return (
      <DataListContext.Provider value={context}>
        <dl
          ref={ref}
          className={[
            // A `<dl>` arrives with the browser's own block margin.
            'm-0 min-w-0',
            orientation === 'vertical'
              ? 'flex flex-col'
              : 'grid [grid-template-columns:var(--n-label)_minmax(0,1fr)] items-baseline',
            orientation === 'vertical'
              ? rowGapClasses[density][size]
              : `${columnGapClasses[density][size]} ${rowGapClasses[density][size]}`,
            className ?? ''
          ]
            .filter(Boolean)
            .join(' ')}
          style={
            {
              // As wide as the widest label, which is what makes every value in
              // the list start at the same place without the caller measuring
              // anything — up to half the list, past which a label wraps rather
              // than pushing the values off the edge of a phone.
              '--n-label': width ?? 'fit-content(50%)',
              ...style
            } as React.CSSProperties
          }
          {...props}
        >
          {children}
        </dl>
      </DataListContext.Provider>
    );
  }
);
