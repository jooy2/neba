'use client';

import * as React from 'react';
import {
  ChartDataTable,
  ChartExport,
  exportLabel,
  ChartLegendBar,
  ChartStatus,
  ChartSummary,
  ChartSurface,
  ChartTooltipPanel,
  markTransitionClasses,
  summarise,
  type ChartBaseProps,
  type ChartTooltipItem,
  useMeasuredWidth,
  useReleaseOutside,
  useVisibility,
  chartHeight,
  initialWidthFor,
  useMeasuredHeight
} from '../../internal/chart-frame.js';
import {
  arcPath,
  categoryAt,
  chartFontSizes,
  compactNumber,
  formatCategory,
  inkOn,
  markGap,
  seriesColor,
  toValue,
  warnPaletteOverflow
} from '../../internal/chart.js';
import { numberFormatter } from '../../internal/format.js';
import { cx, metaTextClasses } from '../../internal/styles.js';
import { chartMessages, emptyMessages, useMessages } from '../../internal/i18n.js';
import type {
  NebaChartCategory,
  NebaChartDatum,
  NebaChartLegend,
  NebaChartSeries,
  NebaChartTooltip
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale } from '../../internal/media.js';

/** How much of the middle is cut out, per shape, when `hole` says nothing. */
const holes = { pie: 0, donut: 0.62, semi: 0.62 } as const;

/**
 * As far as the hole may be opened.
 *
 * Not 1: a ring with no width left is nothing at all, and the arcs would be
 * drawn inside out. Past this the chart has stopped being a picture of shares
 * and become a border, so the cap is where it is on purpose rather than as a
 * guard against a bad number.
 */
const widestHole = 0.92;

export interface PieChartProps extends ChartBaseProps {
  /**
   * The slices. Numbers, or points that carry their own name and colour.
   *
   * One series and not an array of them, because that is what a pie *is*: the
   * slices are the entities here, so each one takes a palette slot of its own
   * and the legend lists them rather than listing series.
   */
  data: readonly NebaChartDatum[];
  /** What each slice is called. Points may carry their own `x` instead. */
  categories?: readonly NebaChartCategory[];
  /**
   * - `pie` — a filled disc. The default.
   * - `donut` — a ring, with room in the middle for the total.
   * - `semi` — half a ring, opened along the bottom. For a gauge, or for a
   *   dashboard tile that is wider than it is tall.
   * @default 'pie'
   */
  shape?: 'pie' | 'donut' | 'semi';
  /**
   * Where the first slice starts, in degrees clockwise from twelve o'clock.
   * Ignored by `semi`, which is defined by where it opens.
   * @default 0
   */
  startAngle?: number;
  /**
   * How much of the middle is cut out, as a fraction of the radius, from `0`
   * for a filled disc to `0.92` for a hairline ring.
   *
   * `shape` already sets it — `0` for a `pie`, `0.62` for a `donut` and a
   * `semi` — and this is the dial behind that, for the ring that has to be
   * thinner or thicker than the house one. A `pie` given a hole is a donut, so
   * reach for `shape` first and for this only when the default ring is the
   * wrong weight: a thin one reads as a progress track and a thick one as a
   * pie with a hole punched in it.
   *
   * `center` needs a hole to sit in, so setting one is also how a `pie` gets a
   * readout in the middle.
   * @default 0 for `pie`, 0.62 for `donut` and `semi`
   */
  hole?: number;
  /**
   * The surface showing between two touching slices, in pixels.
   *
   * A constant on screen and not in the data, which is why it is a length: the
   * gap is what separates two slices of the same hue family, and an angle that
   * looked right on a 300px chart is a wedge out of a 60px one. `0` closes it,
   * and the slices then meet at a hairline the eye has to find on its own.
   *
   * It is never taken off a slice too narrow to spare it, so a one-degree
   * sliver stays a sliver rather than inverting.
   * @default 2
   */
  gap?: number;
  /**
   * What goes in the hole. A `donut` or a `semi` with nothing in the middle is
   * a pie with a bite out of it; the total, or the one figure the chart is
   * about, is what the ring was drawn around.
   */
  center?: React.ReactNode;
  /**
   * Writes each slice's share on it, where the slice is wide enough for the
   * text to fit with room either side. A label that does not fit is dropped
   * rather than clipped — the tooltip and the table still have it.
   *
   * The number written is the **share**, not the value: a share is what a pie
   * is a picture of, and the value is one hover away.
   * @default 'none'
   */
  valueLabels?: 'none' | 'all';
}

/**
 * Parts of a whole, at a glance.
 *
 * The narrowest chart in the library and the easiest one to misuse. An angle is
 * a poor thing to compare — two slices within a few percent of each other are
 * indistinguishable, and a reader cannot rank six of them — so the pie is right
 * for exactly one question: *is one of these most of it?* Anything finer than
 * that, and anything past six slices, is a [BarChart](./bar-chart); a pie of
 * two slices is a [Statistic](./statistic).
 *
 * A slice's colour follows its place in `data`, so a filter that drops one
 * moves every slice after it onto the next colour; a point's own `color`
 * holds it.
 */
export function PieChart(rawProps: PieChartProps) {
  const {
    data,
    categories,
    shape = 'pie',
    startAngle = 0,
    hole,
    gap = markGap,
    center,
    valueLabels = 'none',
    height,
    initialWidth,
    format,
    locale,
    label,
    legend,
    tooltip,
    empty,
    exportable = false,
    exportFileName = 'chart.csv',
    onExport,
    size = 'md',
    variant = 'text',
    padded = false,
    className,
    ...box
  } = useStyleDefaults(rawProps, ['size', 'variant', 'locale']);

  const hostRef = React.useRef<HTMLDivElement>(null);
  const width = useMeasuredWidth(hostRef, { initial: initialWidthFor(initialWidth, height) });
  const messages = useMessages(emptyMessages, locale);
  const chartWords = useMessages(chartMessages, locale);
  const intlLocale = useIntlLocale(locale);
  const tableId = React.useId();

  /* Keyed on what the options say rather than on their identity, as
     `CartesianChart` does: `format` is usually a literal in the JSX, and a new
     function on every render would be a hidden table written again on every
     step of the readout. */
  const formatKey = format ? JSON.stringify(format) : '';
  const formatValue = React.useCallback(
    (value: number) =>
      format ? numberFormatter(intlLocale, format).format(value) : compactNumber(value, intlLocale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [formatKey, intlLocale]
  );

  const values = React.useMemo(() => data.map(toValue), [data]);

  /* A pie's slices are what the legend, the visibility and the palette are all
     keyed on, so they are turned into one-value series here. That is not a
     workaround: everywhere else in the library the thing that gets a colour and
     a legend row is a series, and a slice is playing exactly that part. */
  const slices = React.useMemo<NebaChartSeries[]>(
    () =>
      values.map((value, index) => ({
        name: formatCategory(categoryAt(index, categories, [values]), intlLocale),
        data: [data[index]],
        color: value.color
      })),
    [values, categories, data, intlLocale]
  );

  const visibility = useVisibility(slices);

  /* What the hidden table is handed, held on what it is built from:
     `ChartDataTable` is memoised, and fresh arrays wrote every row of it again
     each time the pointer moved onto another slice. */
  const tableCategories = React.useMemo(() => slices.map((slice) => slice.name ?? ''), [slices]);
  const tableSeries = React.useMemo(() => [{ name: label, data }], [label, data]);
  const tableValues = React.useMemo(() => [values], [values]);

  React.useEffect(() => {
    warnPaletteOverflow(slices.length);
  }, [slices.length]);
  const [active, setActive] = React.useState<number | null>(null);

  useReleaseOutside(hostRef, active !== null, () => setActive(null));

  const summaryId = React.useId();

  const colors = slices.map((slice, index) => seriesColor(slice, index));

  const total = values.reduce(
    (sum, value, index) =>
      // A negative has no share of a whole to be, as on a treemap: it stays in
      // the table and the legend and takes nothing from the total.
      visibility.visible[index] && value.value !== null ? sum + Math.max(0, value.value) : sum,
    0
  );

  const semi = shape === 'semi';
  const measuredHeight = useMeasuredHeight(hostRef, typeof height === 'string');
  const plotHeight = chartHeight(height, size, measuredHeight);
  const fontSize = chartFontSizes[size];

  const legendOptions: NebaChartLegend =
    legend === false
      ? { interactive: false }
      : legend === true || legend === undefined
        ? {}
        : legend;
  const showLegend = legend !== false && slices.length > 1;
  const legendSide = legendOptions.side ?? 'bottom';

  const tooltipOptions: NebaChartTooltip =
    tooltip === false ? { mode: 'none' } : tooltip === true || tooltip === undefined ? {} : tooltip;
  const tooltipOff = tooltipOptions.mode === 'none';

  // A semicircle gets the *whole* height as its radius rather than half of it —
  // it only draws the top half, so reserving room for the bottom one would leave
  // a blank band under the chart. Its centre then sits below the middle of the
  // box by half a radius, which puts the arc itself in the middle: pinned to the
  // bottom edge instead, a wide card would draw a thin band with an empty half
  // above it.
  const centreX = width / 2;
  const outer = Math.max(0, Math.min(width / 2, semi ? plotHeight : plotHeight / 2) - 2);
  const centreY = semi ? Math.min(plotHeight, plotHeight / 2 + outer / 2) : plotHeight / 2;
  const holeFraction = Math.min(widestHole, Math.max(0, hole ?? holes[shape]));
  const inner = outer * holeFraction;

  // A box that has not been measured yet is not an empty pie: a server render
  // has no width at all, and saying "Nothing here" there put the wrong words
  // in the HTML a crawler reads and left the table, the summary and the tab
  // stop out of it. Until there is a width the box stays empty and everything
  // around it is written, as on a GaugeChart.
  const measured = width > 0;
  const nothing = total <= 0 || (measured && outer <= 0);

  // The gap between two slices, as the angle that subtends it at the rim. Wider
  // for a small pie than for a large one, which is the point: the gap is a
  // constant on screen, not a constant in the data. Capped all the same — past
  // about fifteen degrees a gap asked for in pixels on a chart drawn at sixty
  // of them is eating the data rather than parting it.
  const pad = outer > 0 ? Math.min(15, (Math.max(0, gap) / outer) * (180 / Math.PI)) : 0;
  const sweep = semi ? 180 : 360;
  const from = semi ? -90 : startAngle;

  const arcs: {
    index: number;
    start: number;
    end: number;
    value: number;
    share: number;
  }[] = [];

  let angle = from;

  values.forEach((value, index) => {
    if (!visibility.visible[index] || value.value === null || value.value <= 0) {
      return;
    }

    const share = value.value / total;
    const span = share * sweep;

    arcs.push({ index, start: angle, end: angle + span, value: value.value, share });
    angle += span;
  });

  const items: ChartTooltipItem[] =
    active === null
      ? []
      : [
          {
            seriesIndex: active,
            name: slices[active]?.name,
            color: values[active]?.color ?? colors[active],
            value: values[active]?.value ?? null,
            formatted: `${formatValue(values[active]?.value ?? 0)} · ${
              Math.round(
                ((Math.max(0, values[active]?.value ?? 0) / total) * 100 + Number.EPSILON) * 10
              ) / 10
            }%`,
            label: values[active]?.label
          }
        ];

  /* The sheet: one row per slice, the same pairs the hidden table holds. */
  const exportRows = () => [
    ['', label ?? chartWords.label],
    ...slices.map((slice, index) => [slice.name ?? '', values[index]?.value ?? null])
  ];

  return (
    <ChartSurface
      {...box}
      size={size}
      variant={variant}
      padded={padded}
      className={className}
      legendSide={legendSide}
      legend={
        showLegend ? (
          <ChartLegendBar
            series={slices}
            colors={colors}
            options={legendOptions}
            visibility={visibility}
            size={size}
            values={
              legendOptions.showValue
                ? values.map((value) =>
                    value.value === null ? undefined : formatValue(value.value)
                  )
                : undefined
            }
          />
        ) : null
      }
      table={
        nothing ? null : (
          <ChartDataTable
            id={tableId}
            caption={label}
            categories={tableCategories}
            series={tableSeries}
            values={tableValues}
            format={formatValue}
            locale={intlLocale}
          />
        )
      }
    >
      {exportable && !nothing ? (
        <ChartExport
          rows={exportRows}
          fileName={exportFileName}
          onExport={onExport}
          label={exportLabel(chartWords, label)}
        />
      ) : null}

      {/* Two children rather than one: the readout under the picture has to be
          a *sibling* of it and not a child — see `ChartStatus`. */}
      <div
        ref={hostRef}
        role="img"
        tabIndex={nothing ? undefined : 0}
        // Never the bare prop: `label` is optional, and a focusable `role="img"`
        // with nothing to be called by is a tab stop that announces silence.
        aria-label={label ?? chartWords.label}
        aria-describedby={nothing ? undefined : summaryId}
        // A touch leaves as it lifts; a tap pins the slice until a press
        // elsewhere, which `useReleaseOutside` handles.
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') {
            setActive(null);
          }
        }}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          const order = arcs.map((arc) => arc.index);

          if (event.key === 'Escape') {
            // Only a selection is dismissed; with none, Escape belongs to
            // whatever the chart sits in, such as a dialog.
            if (active === null) {
              return;
            }

            setActive(null);
          } else if (tooltipOff || order.length === 0) {
            // With the tooltip off there is no readout to move through, and
            // walking the slices only dimmed the others with nothing said.
            return;
          } else if (event.key === 'Home') {
            setActive(order[0]);
          } else if (event.key === 'End') {
            setActive(order[order.length - 1]);
          } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            const forward = event.key === 'ArrowRight';
            const at = active === null ? -1 : order.indexOf(active);
            // With nothing chosen, the left arrow starts at the last slice,
            // as the right one starts at the first.
            const next = at === -1 ? (forward ? 0 : order.length - 1) : forward ? at + 1 : at - 1;

            setActive(order[(next + order.length) % order.length]);
          } else {
            return;
          }

          event.preventDefault();
        }}
        className={cx(
          'relative w-full rounded-(--neba-radius-xs)',
          'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2'
        )}
        style={{ height: typeof height === 'string' ? height : plotHeight }}
      >
        {nothing ? (
          <div
            className={cx(
              'flex h-full items-center justify-center text-(--neba-muted-fg)',
              metaTextClasses[size]
            )}
          >
            {empty ?? messages.title}
          </div>
        ) : measured ? (
          <svg
            width={width}
            height={plotHeight}
            viewBox={`0 0 ${width} ${plotHeight}`}
            aria-hidden="true"
            className="block"
          >
            {arcs.map((arc) => {
              const dimmed =
                (visibility.hovered !== null && visibility.hovered !== arc.index) ||
                (active !== null && active !== arc.index);

              // The pad is taken off both ends and never off a slice narrower
              // than two of it, or a one-degree sliver inverts and draws the
              // whole circle instead of nothing. Nor off a slice that is alone:
              // there is nothing to part it from, and the gap would be a notch
              // cut into a full ring.
              const room = arcs.length > 1 && arc.end - arc.start > pad * 2 ? pad / 2 : 0;

              return (
                <path
                  key={arc.index}
                  d={arcPath(centreX, centreY, outer, inner, arc.start + room, arc.end - room)}
                  fill={values[arc.index].color ?? colors[arc.index]}
                  opacity={dimmed ? 0.32 : 1}
                  onPointerEnter={tooltipOff ? undefined : () => setActive(arc.index)}
                  className={markTransitionClasses}
                />
              );
            })}

            {valueLabels === 'all'
              ? arcs.map((arc) => {
                  const middle = ((arc.start + arc.end) / 2 - 90) * (Math.PI / 180);
                  const radius = inner > 0 ? (inner + outer) / 2 : outer * 0.68;
                  const text = `${Math.round(arc.share * 100)}%`;

                  // Measured before it is placed: a label wider than the slice
                  // is dropped, never clipped and never spilled over the
                  // neighbour it would then be labelling.
                  const room = (arc.end - arc.start) * (Math.PI / 180) * radius;

                  if (room < fontSize * 2 || outer - inner < fontSize * 1.6) {
                    return null;
                  }

                  return (
                    <text
                      key={arc.index}
                      x={centreX + radius * Math.cos(middle)}
                      y={centreY + radius * Math.sin(middle)}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={fontSize}
                      fontWeight={600}
                      // Inside a filled mark is the one place a label wears
                      // something other than an ink token, and it is chosen by
                      // the fill rather than fixed: white on every slice would
                      // vanish on the pale ones.
                      fill={inkOn(values[arc.index].color, arc.index)}
                      className="tabular-nums"
                    >
                      {text}
                    </text>
                  );
                })
              : null}
          </svg>
        ) : null}

        {/* Before the box is measured the hole has no size, but a full ring's
            centre is the middle of the box whatever its width, so the readout
            is written there and stays where it is when the ring arrives. One
            element either way, so a `center` that holds state keeps it. A
            semicircle's centre depends on the width, and it waits. */}
        {center && (measured ? inner > 0 : !nothing && !semi && holeFraction > 0) ? (
          <div
            className="pointer-events-none absolute flex flex-col items-center justify-center text-center"
            style={
              measured
                ? {
                    left: centreX - inner,
                    top: centreY - inner,
                    width: inner * 2,
                    height: semi ? inner : inner * 2
                  }
                : { inset: 0 }
            }
          >
            {center}
          </div>
        ) : null}

        {active !== null && !tooltipOff ? (
          tooltipOptions.render ? (
            <div className="pointer-events-none absolute top-0 left-1/2 z-10">
              {tooltipOptions.render({
                index: active,
                category: slices[active]?.name ?? active,
                items
              })}
            </div>
          ) : (
            <ChartTooltipPanel
              heading={slices[active]?.name}
              items={items}
              x={centreX}
              y={8}
              flip={false}
              size={size}
            />
          )
        ) : null}
      </div>

      {nothing ? null : (
        <ChartSummary
          id={summaryId}
          template={chartWords.summary}
          locale={intlLocale}
          {...summarise(
            values.filter((_, index) => visibility.visible[index]).map((one) => [one]),
            formatValue
          )}
        />
      )}

      {/* Only where there is a crosshair to report — see `ChartStatus`. */}
      {tooltipOff ? null : (
        <ChartStatus heading={active === null ? undefined : slices[active]?.name} items={items} />
      )}
    </ChartSurface>
  );
}
