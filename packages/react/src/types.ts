/**
 * Shared prop vocabulary for every Neba component.
 *
 * These names and values are deliberately generic: a `size` of `md` or a
 * `color` of `primary` has to mean the same thing on a Button, a Chip, a
 * TextField or a Dialog. Components pick the subset they need from here and
 * never invent a parallel spelling of the same idea.
 */

import type * as React from 'react';

/** Scale of a component. `md` is the desktop default. */
export type NebaSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** Semantic color role. Maps to a token family in `styles.css`. */
export type NebaColor = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';

/**
 * How tightly a component packs its content. Only spacing changes — never the
 * type scale or the control's own height — so a compact and a default control
 * of the same `size` still line up on a shared baseline.
 */
export type NebaDensity = 'default' | 'compact';

/**
 * Which way a component runs. `horizontal` everywhere it is offered, because a
 * vertical control is the exception and an exception should have to be asked
 * for. Divider, ButtonGroup, RadioGroup and Slider all read this.
 */
export type NebaOrientation = 'horizontal' | 'vertical';

/**
 * Which edge of an anchor something is placed against. Tooltip reads this, and
 * so does anything else that hangs a popup off an element.
 *
 * Physical rather than logical — `start`/`end` would be wrong here, because a
 * tooltip above a button is above it in every writing direction.
 */
export type NebaSide = 'top' | 'right' | 'bottom' | 'left';

/**
 * Where something sits along the axis it is not placed on: a tooltip against
 * its trigger, a label set into a divider, the content of a table cell.
 *
 * `start`/`end` rather than `left`/`right` because these flip under RTL, which
 * is the whole reason the library never says `left`.
 */
export type NebaAlign = 'start' | 'center' | 'end';

/**
 * How a bar sits in the page's scroll.
 *
 * The three CSS `position` values that mean something for a bar, spelled the
 * way CSS spells them — this is one of the few ideas where inventing a nicer
 * word (`pinned`, `floating`) would only make a reader look up which CSS it
 * maps to. Toolbar and Pill both read it.
 *
 * - `static` — in the flow, scrolling away with the content.
 * - `sticky` — in the flow until the edge, then held there.
 * - `fixed` — out of the flow entirely, against the viewport.
 */
export type NebaPosition = 'static' | 'sticky' | 'fixed';

/**
 * Which corner of a box something is pinned to. Badge reads this.
 *
 * Deliberately one word built out of the two the library already has —
 * `top`/`bottom` from `NebaSide`, `start`/`end` from `NebaAlign` — rather than
 * a pair of props. A corner is one decision, and splitting it into two would
 * let a caller spell `{ vertical: 'left' }`.
 */
export type NebaCorner = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

/**
 * Which day a week starts on, counted the way `Date.prototype.getDay` counts it:
 * Sunday is `0`, Saturday is `6`.
 *
 * A number rather than `'sunday' | 'monday' | …`, and for once not because the
 * number is shorter. Every date API in the platform already speaks this
 * encoding, so a caller computing the value rather than typing it in — from a
 * user setting, from `Intl`, from a row in a database — has nothing to translate.
 * The pickers default it from the locale, so it is rarely written down at all.
 */
export type NebaWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Which unit a date picker is actually asking for.
 *
 * A calendar already draws three grids — days, months, years — and until now
 * two of them were only a way of reaching the third. This says which one the
 * reader is allowed to stop on, and therefore what the value stands for: one
 * day, one whole month, one whole year.
 *
 * A coarser granularity is not a different value type. The value stays a `Date`
 * and is normalised to the first instant of the unit chosen — the 1st of the
 * month, the 1st of January — because a month picker that reported the 15th
 * would be reporting a day nobody chose.
 */
export type NebaDateGranularity = 'day' | 'month' | 'year';

/**
 * How far a piece of work an agent is doing has got.
 *
 * One vocabulary rather than one per component, for the reason `NebaSize` is
 * one: a tool call and a step of a plan are the same lifecycle seen at two
 * scales, and a library that said `running` on one and `current` on the other
 * would make a caller translate between them in the middle of a transcript.
 * [Timeline](../components/display/timeline) keeps its own three words on
 * purpose — a step of a checkout is `upcoming` rather than `pending`, because
 * nothing is waiting on it.
 *
 * Four, and the list is closed. `success` and `error` are two endings and not
 * one `done` with a flag beside it, because what a reader needs from a failed
 * step is the thing a boolean would bury; and there is no `cancelled`, because
 * a run that was stopped ended without succeeding, which is what `error`
 * already says.
 */
export type NebaRunStatus = 'pending' | 'running' | 'success' | 'error';

/**
 * The viewport widths the layout components branch on, smallest first.
 *
 * Deliberately the same five names as `NebaSize`, and deliberately *not* the
 * same idea: a `size` of `md` is how big a control is, a breakpoint of `md` is
 * how wide the window is. They share a spelling because a caller who has
 * learned one ladder should not have to learn a second set of words for the
 * other, and because every CSS framework worth copying already spells them this
 * way.
 *
 * The widths are Tailwind's own defaults — `sm` 40rem, `md` 48rem, `lg` 64rem,
 * `xl` 80rem — so a Neba grid and a `md:` utility change at the same moment.
 * `xs` is 0: it is the value with no media query around it.
 */
export type NebaBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * How wide content is allowed to get.
 *
 * A step of the measure ladder — `xs` 30rem, `sm` 40rem, `md` 48rem, `lg`
 * 64rem, `xl` 80rem — `none` for no limit, or any CSS length the caller writes:
 * `'60ch'`, `'min(90vw, 72rem)'`, or a number, which is pixels.
 *
 * The ladder shares its five names with `NebaBreakpoint` and four of its five
 * values, which is deliberate: `maxWidth="md"` holds the content to the width
 * at which a `md:` variant starts, so the two ladders line up where a layout
 * needs them to. `xs` is the one step that is not a breakpoint floor, because a
 * measure of zero is not a thing.
 *
 * The `string & {}` is what keeps the five names in a caller's autocomplete: a
 * bare `| string` would swallow the literals and offer nothing.
 */
export type NebaMeasure = NebaSize | 'none' | number | (string & {});

/**
 * A value that may differ per breakpoint.
 *
 * A bare value applies from `xs` up; a partial map applies each entry from its
 * own breakpoint up, so `{ xs: 12, md: 6 }` is full width until 48rem and half
 * from there on. There is no `NebaBreakpoint` that means "only at this width" —
 * every entry is a floor, which is what makes a two-entry map enough to
 * describe most layouts.
 */
export type NebaResponsive<T> = T | Partial<Record<NebaBreakpoint, T>>;

/**
 * How a row distributes the space it has left over along its main axis.
 *
 * The three positional values are `NebaAlign`'s — logical, so they flip under
 * RTL — and the three distribution values keep their CSS spelling, because
 * `space-between` is what the property is called and inventing `between` would
 * be a second name for something that already has one.
 */
export type NebaJustifyContent =
  NebaAlign | 'space-between' | 'space-around' | 'space-evenly' | 'stretch';

/**
 * How items sit across the axis they are laid out on. `stretch` is the default
 * everywhere it is offered: a row of cards is a row of cards of one height.
 */
export type NebaAlignItems = NebaAlign | 'stretch' | 'baseline';

/** The same, for one item overriding the row around it. */
export type NebaAlignSelf = NebaAlignItems | 'auto';

/**
 * Visual weight of a component's surface.
 *
 * - `solid` — filled, carries the color. One per view, for the primary action.
 * - `outline` — translucent surface with a hairline border. Secondary actions.
 * - `text` — no surface until hovered. Tertiary/inline actions.
 */
export type NebaVariant = 'solid' | 'outline' | 'text';

/**
 * How far a surface sits off the page, as a drop shadow.
 *
 * `0` is the default everywhere and means flat — the acrylic edge alone is what
 * separates the control from its background. Raise it only for surfaces that
 * genuinely float above the content around them. Hovering adds a level and
 * pressing removes one, so a flat control still answers a press without moving.
 */
export type NebaElevation = 0 | 1 | 2 | 3;

/**
 * Where a field-shaped component draws its label.
 *
 * - `top` — above the field, in a line of its own. The default.
 * - `notch` — on the field's top edge, in a gap cut out of the border.
 * - `float` — inside the field, where the placeholder would be, while the field
 *   is empty and nothing in it has the focus; it rises into the notch the
 *   moment either stops being true.
 *
 * `notch` and `float` take no height of their own. The label stands half a
 * line above the field's top edge instead of a line above it, so a column of
 * notched fields is shorter than the same column with their labels on top.
 *
 * A field that draws something at its start — a `startIcon`, the split
 * steppers of a NumberField — keeps a `float` label in the notch, because the
 * place it would rest is taken.
 */
export type NebaLabelPlacement = 'top' | 'notch' | 'float';

/**
 * The seven effects the `transition` prop takes, which is the **entrance**
 * vocabulary: everything a component can be given to arrive on.
 *
 * They are named after what a reader sees rather than after the CSS property
 * underneath: `zoom` and `grow` are both a change of scale, and they are two
 * words because they are two *gestures* — one arrives from the middle of where
 * it will end up, the other unfolds from nothing.
 *
 * Two `Animate*` components are deliberately **not** in it, and not only
 * because neither is an entrance. This union is two `Record`s in
 * `internal/animate.tsx`, an object literal cannot be tree-shaken per key, and
 * those two tables are a fixed cost on every component that offers a
 * `transition` — so `AnimateFloat`'s drift, which has no arrival in it, and
 * `AnimateShake`'s reply to a failed form would be paid for by every Chip on
 * every page that draws one. They bring their own keyframe instead.
 *
 * Everything past a keyframe is a component rather than a value. A typewriter,
 * a marquee, a headline reel, a split line, a settling scramble and a counted
 * number all need to know what their children *are*, and a prop that only sets
 * class names cannot.
 */
export type NebaAnimation = 'fade' | 'grow' | 'slide' | 'zoom' | 'rotate' | 'blink' | 'reveal';

/**
 * What drives an animation's progress.
 *
 * - `time` — the clock. The default, and what every other prop on an animation
 *   is written against.
 * - `view` — how far the element has travelled through the viewport. The
 *   animation has no duration of its own any more: scrolling forwards plays it
 *   forwards, scrolling back plays it back, and stopping halfway holds it
 *   halfway. `duration`, `delay`, `repeat` and every `trigger` are ignored,
 *   because the scroll position *is* the trigger.
 *
 * Where `animation-timeline` is not supported the effect falls back to `time`
 * and runs on mount, which is the same content delivered a plainer way.
 */
export type NebaAnimateTimeline = 'time' | 'view';

/**
 * What makes an animation run.
 *
 * - `mount` — as soon as it is on the page. The default, and the only one that
 *   needs nothing from the caller.
 * - `visible` — when it is scrolled into view. Once, unless `once` is off.
 * - `hover` — while the pointer is on it, restarting from the beginning on each
 *   entry. Keyboard focus counts as a pointer here, or the effect would be
 *   unreachable without a mouse.
 * - `manual` — never on its own. `play` is what runs it.
 */
export type NebaAnimateTrigger = 'mount' | 'visible' | 'hover' | 'manual';

/** Whether an effect brings its child in or takes it away. */
export type NebaAnimateMode = 'in' | 'out';

/**
 * How many times an animation runs. `'infinite'` rather than `Infinity`,
 * because it is written into CSS as that word and a caller who types the
 * number would be surprised by which one worked.
 */
export type NebaAnimateRepeat = number | 'infinite';

/**
 * The settings every `Animate*` component takes, and the reason they are one
 * interface: a `delay` of 200 has to mean the same thing on a fade and on a
 * marquee, exactly as a `size` of `md` means one height everywhere.
 *
 * Durations and delays are milliseconds — numbers, not CSS strings. A prop
 * whose type is `string` invites `'0.4s'`, and then two components in the same
 * screen are written in two units.
 */
/**
 * The three props that turn one effect on a box into the same effect on the
 * things inside it, one after another.
 *
 * They are their own bundle rather than part of `NebaAnimateProps` because only
 * some of the eleven can take them. An effect that already has to understand its
 * children — a marquee that duplicates them, a headline that swaps between them,
 * a typewriter that counts characters — has no second axis to spend on order.
 *
 * `delay` and `duration` stay what they were: what *every* child gets. These
 * three are the difference between them.
 */
export interface NebaStaggerProps {
  /**
   * How long after one child the next one starts, in milliseconds.
   *
   * `0` — the default everywhere but `AnimateAppear` — animates the box itself
   * and leaves the children alone, which is the plain single-element effect.
   * Anything above it moves the animation onto each child in turn.
   * @default 0
   */
  stagger?: number;
  /**
   * How much longer each successive child takes than the one before it, in
   * milliseconds. Negative to speed them up down the list.
   *
   * A duration never goes below zero however far the list runs.
   * @default 0
   */
  durationStep?: number;
  /**
   * Runs the children from the last to the first. Only the *order* reverses —
   * each child still plays forwards.
   * @default false
   */
  reverse?: boolean;
}

export interface NebaAnimateProps {
  /** How long one run takes, in milliseconds. */
  duration?: number;
  /** How long before it starts, in milliseconds. @default 0 */
  delay?: number;
  /** The easing curve, as CSS writes it. @default the house curve */
  easing?: string;
  /** How many times it runs. @default 1 */
  repeat?: NebaAnimateRepeat;
  /** Runs every other pass backwards, so a repeat returns instead of jumping. */
  alternate?: boolean;
  /** Holds the animation where it is. @default false */
  paused?: boolean;
  /** What starts it. @default 'mount' */
  trigger?: NebaAnimateTrigger;
  /**
   * Runs it, when `trigger` is `manual`. Each `false` → `true` starts it over,
   * and so does a number that changes: a count of failed attempts replays a
   * shake on every failure without remounting what is inside it. `0` is stopped.
   */
  play?: boolean | number;
  /**
   * With `trigger="visible"`, whether it runs only the first time. Off, it runs
   * again every time the element comes back into view.
   * @default true
   */
  once?: boolean;
  /**
   * With `trigger="visible"`, how much of the element has to be on screen
   * before it counts as visible, from `0` to `1`. On an element larger than the
   * screen it is a share of the screen instead: `0.2` is a fifth of the screen
   * filled by it, rather than a fifth of something no screen can show.
   * @default 0.2
   */
  threshold?: number;
}

/**
 * The two props that swap the clock for the scrollbar.
 *
 * Their own bundle rather than part of `NebaAnimateProps`, for the reason
 * `NebaStaggerProps` is: only the effects whose motion is one `@keyframes` on
 * the element itself can be pointed at another timeline. A marquee that measures
 * its own track, a typewriter counting characters and a light travelling round a
 * ring of its own are motion written in other places, and offering them a prop
 * that quietly did nothing would be worse than not offering it.
 */
export interface NebaTimelineProps {
  /**
   * What drives the progress: the clock, or how far the element has travelled
   * through the viewport.
   *
   * `view` costs `duration`, `delay`, `repeat` and `trigger` — a scroll-driven
   * animation has no time in it, and the scroll position is what starts it. It
   * falls back to `time` where the browser has no `animation-timeline`, which
   * plays the effect once on mount.
   * @default 'time'
   */
  timeline?: NebaAnimateTimeline;
  /**
   * The scroll range a `view` timeline is mapped over, written the way CSS
   * `animation-range` is: `entry 0% cover 45%` is the default, which plays the
   * effect out over the first part of the element's journey up the screen.
   */
  range?: string;
}

/** The options a `transition` prop takes when a bare effect name is not enough. */
export interface NebaTransitionOptions {
  /** Which effect. */
  type: NebaAnimation;
  /** Milliseconds. */
  duration?: number;
  /** Milliseconds. @default 0 */
  delay?: number;
  /** CSS easing. @default the house curve */
  easing?: string;
  /** @default 1 */
  repeat?: NebaAnimateRepeat;
  /** Runs every other pass backwards. */
  alternate?: boolean;
  /** Which edge a `slide` comes from. @default 'bottom' */
  from?: NebaSide;
  /** How far a `slide` travels — a CSS length, or a number in pixels. */
  distance?: number | string;
  /** Where a `grow` or a `zoom` starts, as a multiple of its final size. */
  scale?: number;
  /** How far a `rotate` turns from, in degrees. */
  angle?: number;
  /** Which edge a `reveal` is wiped from. @default 'left' */
  side?: NebaSide;
  /** What drives the progress. @default 'time' */
  timeline?: NebaAnimateTimeline;
  /** The scroll range a `view` timeline is mapped over, as CSS writes it. */
  range?: string;
}

/**
 * An entrance animation on a component that displays something.
 *
 * A bare effect name is the whole of what most callers want —
 * `transition="fade"` — and the object form is there for the rest.
 *
 * It runs on mount and once, except `blink`, which repeats until its `repeat`
 * says otherwise: a blink that ran once would be a flicker. Anything else — replaying on scroll, on hover, or
 * under your own control — is what the `Animate*` components are, and any
 * component can be wrapped in one. This prop exists so the common case does not
 * need an extra element in the tree.
 *
 * It is offered on components that *display* something and on none that are
 * pressed. A control that moves under the pointer is the one thing the design
 * language rules out, and a `transition` on a Button would be exactly that.
 */
export type NebaTransition = NebaAnimation | NebaTransitionOptions;

/* ---------------------------------------------------------------------------
 * Charts
 *
 * The vocabulary the chart components share, and the reason it is here rather
 * than in one of them: a `series` handed to a LineChart has to be the same
 * `series` a BarChart takes, or switching a dashboard tile from one to the
 * other is a rewrite instead of a rename. The same argument `NebaSize` makes.
 *
 * Everything below describes *data*. How a chart draws it — the curve, the
 * stacking, the hole in a donut — belongs to the component, because that is
 * exactly the part that differs.
 * ------------------------------------------------------------------------- */

/**
 * Where a point sits along the category axis.
 *
 * A `Date` is accepted because a time series is the common case and converting
 * one to a string at the call site is what makes two charts of the same data
 * label their axes differently.
 */
export type NebaChartCategory = string | number | Date;

/**
 * One value, with everything the chart might want to know about it.
 *
 * `y` of `null` is a **gap** and not a zero — a sensor that was offline, a month
 * that has not closed yet. A line breaks across it, an area breaks with it, and
 * a bar is not drawn. This distinction is the whole reason a datum may be
 * `null` at all: a chart that renders missing data as zero is a chart that
 * reports an outage as a collapse.
 */
export interface NebaChartPoint {
  /**
   * Its place on the category axis. Optional — without it the point is placed
   * by its index, against `categories` if the chart was given any.
   */
  x?: NebaChartCategory;
  /** The value. `null` is a gap. */
  y: number | null;
  /**
   * A second magnitude, for the marks that have one: the radius of a bubble,
   * the weight of a tile. Ignored by the charts that do not.
   */
  z?: number;
  /**
   * Overrides the series' colour for this one point — the slice worth pointing
   * at, the bar that is over budget. Any CSS colour, or a `NebaColor` family.
   */
  color?: string;
  /** What the tooltip, the legend and any value label say instead of `y`. */
  label?: React.ReactNode;
}

/** A number, a gap, or a point that says more about itself. */
export type NebaChartDatum = number | null | NebaChartPoint;

/**
 * One line, one band of bars, one ring of slices — and the unit identity is
 * attached to.
 *
 * Colour follows the series, never its position in the drawing: a chart whose
 * legend is filtered keeps every survivor on the colour it had. That is why the
 * slot a series takes is decided by where it sits in this array and not by how
 * many of its neighbours are currently visible.
 */
export interface NebaChartSeries {
  /**
   * Its name in the legend, the tooltip and the data table. A chart with two or
   * more series always shows a legend, so a series without a name is a series
   * the reader cannot identify.
   */
  name?: string;
  /** The values, in category order. */
  data: readonly NebaChartDatum[];
  /**
   * Overrides the palette slot this series would otherwise take. A `NebaColor`
   * family name, or any CSS colour.
   *
   * This is the one place in the library where a colour is not a semantic role,
   * and it is deliberate: a series is an *entity* — a region, a plan, a
   * competitor — and nothing about it means success or danger. Reach for it to
   * match a brand or to hold a colour steady across two charts, not to say how
   * a number should be felt.
   */
  color?: NebaColor | (string & {});
  /**
   * Starts the series hidden. Only meaningful with an interactive legend, which
   * is what turns it back on.
   * @default false
   */
  hidden?: boolean;
  /**
   * Which value axis this series is measured against.
   *
   * `secondary` is for the series whose units are not the others' — revenue
   * beside a conversion rate, a count beside a duration. It is read only when
   * the chart was given a `secondaryAxis`, and never on a stacked chart: a
   * stack is a total, and a total across two units is not a number.
   *
   * Reach for it rarely. Two scales on one plot let a caller make any two
   * series look like they move together by choosing the ranges, and a reader
   * has no way to see that it was done — which is why the second axis is drawn
   * on the far edge and labelled rather than merely implied.
   * @default 'primary'
   */
  axis?: 'primary' | 'secondary';
}

/**
 * One span on a [TimelineChart] — a stretch of time with two ends.
 *
 * Its own type rather than a `z2` or an `x2` bolted onto `NebaChartPoint`,
 * because a second position on the axis is a field the other six charts would
 * carry and never read. The trade the whole `types.ts` makes is that a name
 * means one thing everywhere; a `NebaChartPoint` that sometimes has an end and
 * usually does not is the opposite of that.
 *
 * `start` and `end` rather than `x` and `end`: a span has two places on the
 * axis, and naming one of them `x` only reads correctly to someone who already
 * knows which one it is.
 */
export interface NebaTimelinePoint {
  /** When it begins. A `Date`, or a number of milliseconds. */
  start: NebaChartCategory;
  /** And when it is done. A span that ends before it starts is drawn either way round. */
  end: NebaChartCategory;
  /** What the span is called, in the tooltip and the table. */
  label?: React.ReactNode;
  /** Overrides its row's colour for this one span. */
  color?: NebaColor | (string & {});
}

/**
 * One row of a TimelineChart, and everything on it.
 *
 * A row is a series — one entity, one name, one colour — but its data are
 * spans rather than values, so it cannot be a `NebaChartSeries`. There is no
 * `hidden` here and no legend to pair it with: a Gantt's rows *are* its
 * category axis, already named down the side, and a twenty-entry legend
 * restating them is not a filter anyone wants.
 */
export interface NebaTimelineSeries {
  /** Its name on the axis, in the tooltip and in the table. */
  name?: string;
  /**
   * The spans on this row. Overlapping ones each take a lane of their own, the
   * row splitting its height between them.
   */
  data: readonly NebaTimelinePoint[];
  /** Overrides the palette slot this row would otherwise take. */
  color?: NebaColor | (string & {});
}

/** How a line gets from one point to the next. */
export type NebaChartCurve = 'linear' | 'smooth' | 'step';

/**
 * What a line or a band does where a value is missing.
 *
 * - `gap` — breaks. The default, and the honest one: a `null` is a month that
 *   has not closed or a sensor that was offline, and a chart that draws over
 *   the hole has stated a number nobody measured.
 * - `connect` — joins the two sides with a straight segment. For a gap that is
 *   an artefact of how the data was collected rather than a fact about the
 *   world — a reading that failed to arrive for something that never stopped.
 * - `zero` — reads the gap as a nought, everywhere: the line goes to the
 *   baseline, the axis takes the nought into its range, and the tooltip and the
 *   table say `0` rather than nothing. That last part is the point of it being
 *   here rather than a change to the drawing alone — a picture that touches
 *   zero over a table that says "no reading" is two answers to one question.
 *   Reach for it when a missing row genuinely means none happened, which is
 *   what an event count usually means and what a rate never does.
 */
export type NebaChartNulls = 'gap' | 'connect' | 'zero';

/**
 * Which values are written onto the marks themselves.
 *
 * The default is `none` everywhere, and that is not timidity — a number beside
 * every point is the most reliable way to make a chart unreadable. Label the
 * end, or the extremes, and let the axis and the tooltip carry the rest;
 * `'all'` is there for the eight-bar chart where it genuinely is the answer.
 */
export type NebaChartValueLabels = 'none' | 'last' | 'extremes' | 'all';

/**
 * What the pointer uncovers.
 *
 * - `index` — every series at the category under the pointer, with a crosshair.
 *   The default on anything with a shared x axis, because the question a line
 *   chart is asked is "what happened in March", not "what is this pixel".
 * - `item` — the one mark being pointed at.
 * - `none` — no tooltip. The values still have to be readable some other way.
 */
export type NebaChartTooltipMode = 'index' | 'item' | 'none';

/** One series' answer at the category the pointer is on. */
export interface NebaChartTooltipItem {
  /** Its place in the `series` array — the same index its colour came from. */
  seriesIndex: number;
  name?: string;
  color: string;
  value: number | null;
  /** `value` run through the chart's `format`. */
  formatted: string;
  /** What the point called itself, if it said. */
  label?: React.ReactNode;
}

/** What a custom tooltip is handed. */
export interface NebaChartTooltipContext {
  index: number;
  category: NebaChartCategory;
  /** Only the series that are visible and have a value here. */
  items: readonly NebaChartTooltipItem[];
}

/** The tooltip, when a bare `true` or `false` is not enough. */
export interface NebaChartTooltip {
  /** @default 'index', or 'item' on ScatterChart and TimelineChart */
  mode?: NebaChartTooltipMode;
  /**
   * The line dropped through the plot at the active category. On in `index`
   * mode, where it is what says which column the numbers belong to.
   */
  crosshair?: boolean;
  /** Draws the panel. Without it the chart draws its own. */
  render?: (context: NebaChartTooltipContext) => React.ReactNode;
}

/**
 * A line, or a band, drawn across a plot at a value the data has none of.
 *
 * A target, an SLA, a budget, last year's average, the window a forecast
 * covers. It is the one thing on a chart that is neither a mark nor chrome: it
 * carries meaning, so it is drawn heavier than a gridline — and it is not the
 * reader's data, so it is dashed and neutral rather than taking one of the
 * eight series hues.
 *
 * The scale is widened to hold it. A target drawn off the top of the plot is a
 * target nobody can see, and moving every mark down a little to make room is
 * the cheaper of the two costs.
 */
export interface NebaChartReference {
  /** Where it sits, in the units of the axis it is read against. */
  value: number;
  /**
   * Turns the line into a band that runs from `value` to here — a tolerance, a
   * quarter, the range a forecast covers. Drawn as a wash with an edge at each
   * end, so what is inside it stays readable.
   */
  to?: number;
  /**
   * Which axis the numbers are read against.
   *
   * - `value` — the one the marks are measured on. A target, a budget, a limit.
   * - `category` — the one they are placed along, for a rule that says *when*:
   *   a release, a policy change. On an axis of columns the number is the
   *   column's index; on one of dates or numbers it is a point on that scale.
   * @default 'value'
   */
  axis?: 'value' | 'category';
  /**
   * What it is called, written at the far end of it. SVG text, so a string:
   * an element has nowhere to go.
   */
  label?: string;
  /**
   * Its colour. A `NebaColor` family, or any CSS colour.
   *
   * Neutral by default, and that is the right answer more often than it looks:
   * a reference in `danger` says the line is the bad thing, when usually the
   * bad thing is the data crossing it.
   * @default the muted ink
   */
  color?: NebaColor | (string & {});
  /**
   * Draws it as a solid rule. Dashed otherwise, which is what says a line is a
   * threshold rather than one more gridline.
   * @default false
   */
  solid?: boolean;
}

/**
 * The strip under a plot that says which part of a long series is drawn.
 *
 * A chart of two thousand points is a chart with no points on it: every column
 * is a fraction of a pixel wide and the shape is a smear. The answer is not to
 * draw fewer of them — that is the caller's data — but to draw a window of
 * them, and to put the whole series under the plot small so the reader can see
 * where the window is and move it.
 *
 * The window is in **category indices**, inclusive at both ends, because that
 * is what a category axis is indexed by whether it holds dates, numbers or
 * columns.
 */
export interface NebaChartBrush {
  /** Which categories the window covers to begin with. Defaults to all of them. */
  defaultRange?: readonly [number, number];
  /** The window, for a chart whose range the caller holds. */
  range?: readonly [number, number];
  /** Called with the new window whenever the reader moves it. */
  onRangeChange?: (range: [number, number]) => void;
  /**
   * How tall the strip is, in pixels. Drawn **inside** the chart's own height,
   * like the axis labels, so a card sized to the chart is a card it fits in.
   * @default 32
   */
  height?: number;
}

/** One axis of a cartesian chart. */
export interface NebaChartAxis {
  /** Leaves the axis undrawn — its rule, its ticks and its labels. */
  hidden?: boolean;
  /** A name for what the axis measures, set beside it. */
  label?: React.ReactNode;
  /**
   * The gridlines this axis casts across the plot. On by default for the value
   * axis and off for the category axis, which is the only arrangement where the
   * grid helps read a value without turning the plot into graph paper.
   */
  grid?: boolean;
  /**
   * Where the scale starts and ends. Left out, both are taken from the data —
   * the value axis from zero, so a bar's length stays proportional to its
   * value. Set `min` only when zero is genuinely not the baseline.
   */
  min?: number;
  max?: number;
  /** Roughly how many ticks. The scale still rounds to clean numbers. */
  tickCount?: number;
  /**
   * How a tick is written, overriding the chart's own `format`. A tick is SVG
   * text, so this returns a string or a number: an element has nowhere to go and
   * was written out as `[object Object]`.
   */
  tickFormat?: (value: NebaChartCategory, index: number) => string | number;
  /**
   * Turns the labels by this many degrees, between `-90` and `90`. Negative
   * tilts them up to the right, which is the one most readers have met;
   * positive tilts them down, and `-90` stands them on end.
   *
   * What it buys is **all** of the labels. Flat, a long category name has one
   * slot to fit in, so the axis either cuts it to an ellipsis or drops every
   * second one; turned, each label only has to clear its neighbour across its
   * own height, and a dozen product names fit where three did. What it costs is
   * a band of the plot and a label nobody can read at a glance, so it is worth
   * it when the names are what the reader came for and not when the shape is.
   *
   * Only the **category** axis reads it, and only on a chart that draws that
   * axis along the bottom: a horizontal chart already gives each label a row of
   * its own, and a value tick is a rounded number that was never cut. The band
   * under the plot grows to hold the turned labels, up to a cap — past that
   * they are still cut, because a chart that is mostly axis is not a chart.
   * @default 0
   */
  tickAngle?: number;
  /**
   * How much room the axis keeps for its ticks and its label, in pixels.
   * Measured from the ticks themselves otherwise; set it when a long category
   * name needs more, or when two charts stacked on a dashboard have to line
   * their plots up.
   */
  thickness?: number;
}

/** Where the legend sits, and whether it does anything when clicked. */
export interface NebaChartLegend {
  /** Which edge of the plot. @default 'bottom' */
  side?: NebaSide;
  /** Where along that edge. @default 'center' */
  align?: NebaAlign;
  /**
   * Clicking an entry hides and shows its series; hovering one dims the rest.
   * @default true
   */
  interactive?: boolean;
  /** Draws each series' current value beside its name. @default false */
  showValue?: boolean;
}

/**
 * A point on a scale, and the colour family a reading takes once it has reached
 * it.
 *
 * The one place in the library where a semantic colour is *computed*, and the
 * reason it is here rather than in whichever component needed it first: a Meter
 * and a GaugeChart are the same reading in two shapes, and a page carrying both
 * must not disagree about where amber starts. Left to the caller that would be
 * a ternary at every call site, and the fourth one would.
 */
export interface NebaThreshold {
  /** The value from which this family applies, in the reading's own units. */
  from: number;
  /** What the bar, or the arc, turns at and above that point. */
  color: NebaColor;
}

/** Style props shared by most components; spread into their own prop types. */
export interface NebaStyleProps {
  /** @default 'solid' */
  variant?: NebaVariant;
  /** @default 'md' */
  size?: NebaSize;
  /** @default 'primary' */
  color?: NebaColor;
  /** @default 'default' */
  density?: NebaDensity;
}

/* ---------------------------------------------------------------------------
 * Slots
 *
 * `className` is the root, everywhere and without exception. What follows is
 * for everything behind it.
 * ------------------------------------------------------------------------- */

/**
 * Class names for the parts of a component that its `className` cannot reach.
 *
 * A component that draws one element needs none of this: `className` lands on
 * that element and there is nothing else to say. A component that draws six —
 * a field with a label, a shell, a control and two lines of text under it — has
 * five parts a caller can see, can want to change, and has no way to name. That
 * is what this is for, and it is the whole of what it is for.
 *
 * **There is never a `root` key.** `className` is the root, on every component
 * in the library, and a `classNames.root` beside it would be a second spelling
 * of an idea that already has one. The rule that keeps `size` meaning one thing
 * applies here too.
 *
 * A slot name is a promise about the element behind it, so the union each
 * component declares is deliberately short. Only parts that are *structurally*
 * there — a label is a label whatever the field is — get a name; the wrappers
 * that exist to hold a flex direction do not, because naming one freezes a
 * layout decision into the public API.
 */
export type NebaSlots<Slot extends string> = Partial<Record<Slot, string>>;

/**
 * Key combinations a control acts on, as a map from the combination to what it
 * does.
 *
 * The combinations are written the way [Shortcut](../components/shortcut) draws
 * them — `'Enter'`, `'Mod+Enter'`, `'Escape'` — and that is the point rather
 * than a convenience: a key a product *shows* a reader and a key it *binds* have
 * to be spelled the same, or the label on the screen is a claim nobody checked.
 * `Mod` is Command on a Mac and Control everywhere else.
 *
 * A map rather than an `onShortcut(combination, event)`, because a caller with
 * three shortcuts wants three functions and not a `switch`. The modifiers are
 * matched exactly, so `Enter` and `Mod+Enter` are two entries that never both
 * fire.
 *
 * It is not a replacement for `onKeyDown`, which still sees every keystroke.
 * This is for the case a component cannot express any other way: a key the
 * control itself already has an opinion about.
 */
export type NebaShortcuts<E extends Element = HTMLElement> = Record<
  string,
  (event: React.KeyboardEvent<E>) => void
>;

/**
 * The parts every field-shaped component draws, and the reason they are one
 * type: a `classNames.label` has to mean the label on a TextField, a Select, a
 * Checkbox and a RadioGroup alike, exactly as a `size` of `md` means one height
 * everywhere.
 *
 * - `label` — the field's own name, above it or beside it.
 * - `control` — the thing the reader actually operates: the `<input>`, the
 *   trigger, the tick, the track.
 * - `description` — the helper line under it.
 * - `error` — the message that replaces it when the field is invalid.
 *
 * Four rather than more, because these four are the ones that exist on all of
 * them. A shell around the control, a popup, a chip — those are real parts, but
 * only some fields have them, and a slot offered on a component that cannot
 * draw it is a slot that does nothing.
 */
export type NebaFieldSlot = 'label' | 'control' | 'description' | 'error';
