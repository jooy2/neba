'use client';

import * as React from 'react';
import {
  CartesianChart,
  chartTableClasses,
  markTransitionClasses,
  tableRuns,
  useDeferredRows,
  type CartesianChartProps,
  type CartesianContext,
  type CartesianLayout,
  type ChartMark,
  type ChartTooltipItem
} from '../../internal/chart-frame.js';
import {
  barBandRatio,
  barMaxThickness,
  barRadius,
  formatTimeTicks,
  formatTimeValue,
  markGap,
  resolveColor,
  seriesColor,
  timeScale,
  toNumber,
  type TimeScale
} from '../../internal/chart.js';
import { chartMessages, useMessages } from '../../internal/i18n.js';
import type { NebaChartCategory, NebaTimelinePoint, NebaTimelineSeries } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale } from '../../internal/media.js';

/**
 * `brush` is left out because a timeline cannot honour it: the window is cut
 * by row, and every span on a row outside it would still be drawn past the
 * plot. `secondaryAxis` goes with it — there is one axis of time. So does
 * `format`: the axis, the tooltip, the table and the summary all write times,
 * and a number format has nothing left to write.
 */
export interface TimelineChartProps extends Omit<
  CartesianChartProps,
  'series' | 'categories' | 'legend' | 'brush' | 'secondaryAxis' | 'format'
> {
  /**
   * One row per series, and the spans on it. A row's name is what the axis
   * says down the left-hand side.
   */
  series: readonly NebaTimelineSeries[];
  /**
   * Where the time axis starts and ends. Taken from the spans otherwise, and
   * rounded outward to a date a calendar has a name for.
   */
  min?: NebaChartCategory;
  max?: NebaChartCategory;
  /**
   * How thick a bar may get, in pixels. Below the cap the bars fill their share
   * of the row; above it the leftover stays as air.
   * @default the `size` ladder — 24 at `md`
   */
  barSize?: number;
  /**
   * Cuts the corners off a span.
   *
   * Both ends, unlike a [BarChart](./bar-chart), where the baseline end stays
   * square. A span grows from nothing: neither of its ends is a zero, so
   * neither is the one the reader is measuring from.
   * @default true
   */
  rounded?: boolean;
}

/**
 * Work against time — a row per thing, a bar per stretch of it.
 *
 * The two axes are a set of rows and a calendar, which makes this a
 * [BarChart](./bar-chart) turned on its side with the baseline taken away:
 * every bar starts where its own data says rather than at zero, so what the
 * chart is about is *when* rather than *how much*.
 *
 * Not to be confused with [Timeline](../display/timeline), which is a list of
 * steps and draws no axis at all. That one is for a sequence of events; this
 * one is for how long each of them took.
 */
export function TimelineChart(rawProps: TimelineChartProps) {
  const {
    series,
    min,
    max,
    barSize,
    rounded = true,
    size = 'md',
    density = 'default',
    xAxis,
    yAxis,
    locale,
    references,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'density', 'locale']);
  const intlLocale = useIntlLocale(locale);

  /* The rows, as instants, in lanes. Done once here rather than in the marks
     builder, because the axis has to be solved before anything can be placed on
     it — and because the lane a span sits in is a fact about the data rather
     than about the pixels. */
  const rows = React.useMemo(() => series.map(packRow), [series]);
  const spans = React.useMemo(() => rows.map((row) => row.spans), [rows]);

  const extent = React.useMemo(() => {
    let low = Infinity;
    let high = -Infinity;
    let seen = false;

    for (const row of spans) {
      for (const one of row) {
        if (!one) {
          continue;
        }

        seen = true;
        low = Math.min(low, one.from);
        high = Math.max(high, one.to);
      }
    }

    /* A reference is a moment on the time axis — a deadline, today — and one
       outside the spans was drawn off the plot, where nobody could see it.
       The axis takes it in, as every other chart's value axis does. */
    for (const one of references ?? []) {
      if ((one.axis ?? 'value') !== 'value') {
        continue;
      }

      for (const at of one.to === undefined ? [one.value] : [one.value, one.to]) {
        seen = true;
        low = Math.min(low, at);
        high = Math.max(high, at);
      }
    }

    return seen ? { min: low, max: high } : null;
  }, [spans, references]);

  const scale = React.useMemo(
    () =>
      timeScale(extent, {
        min: toNumber(min) ?? undefined,
        max: toNumber(max) ?? undefined,
        tickCount: yAxis?.tickCount
      }),
    [extent, min, max, yAxis?.tickCount]
  );

  const tickTexts = React.useMemo(
    () => formatTimeTicks(scale.ticks, scale.unit, intlLocale),
    [scale, intlLocale]
  );

  const colors = React.useMemo(() => series.map((row, index) => seriesColor(row, index)), [series]);

  /* One synthetic series, with an entry per row.
     The frame counts *categories* along the band axis and stacks series within
     each one; a Gantt has the opposite shape — one row per entity, and several
     marks along each row. So the rows are handed over as the categories, and
     this stands in for the series the frame expects to find them under. A row
     with no spans is a `null`, which is what makes an empty chart empty. */
  const filler = React.useMemo(
    () => [{ data: spans.map((row) => (row.some(Boolean) ? 1 : null)) }],
    [spans]
  );

  /* Whether the dates the spans are written with need their time. A span that
     starts or ends away from midnight on an axis that ticks in days was written
     as its date alone, so a two-hour meeting read as starting and ending at
     once; and one span written with its time beside others written without
     would be a table whose columns disagree, so it is decided for them all. */
  const clock = React.useMemo(() => {
    const unit = spanUnit(scale.unit);

    return (
      (unit === 'day' || unit === 'week') &&
      spans.some((row) =>
        row.some((one) => one !== null && (offMidnight(one.from) || offMidnight(one.to)))
      )
    );
  }, [spans, scale.unit]);

  /* The plot is described by how many spans it draws and when the first starts
     and the last ends. The frame would otherwise count the filler series, which
     is a one per row and says nothing about time. */
  const summary = React.useMemo(() => {
    let count = 0;
    let first = Infinity;
    let last = -Infinity;

    for (const row of spans) {
      for (const one of row) {
        if (!one) {
          continue;
        }

        count += 1;
        first = Math.min(first, one.from);
        last = Math.max(last, one.to);
      }
    }

    return count === 0
      ? { count, min: '', max: '' }
      : {
          count,
          min: formatTimeValue(first, spanUnit(scale.unit), intlLocale, clock),
          max: formatTimeValue(last, spanUnit(scale.unit), intlLocale, clock)
        };
  }, [spans, scale.unit, intlLocale, clock]);

  const names = React.useMemo(
    () => series.map((row, index) => row.name ?? `${index + 1}`),
    [series]
  );

  const thickness = barSize ?? barMaxThickness[size];
  const words = useMessages(chartMessages, locale);

  const marks = React.useCallback(
    (layout: CartesianLayout): ChartMark[] => {
      const list: ChartMark[] = [];

      rows.forEach((row, index) => {
        /* A row's lanes share its band, exactly as grouped bars share a
           category's: each takes an equal cut with the 2px of surface between
           them, and the whole group stays centred on the row's own tick. A row
           with one lane is unchanged, which is the point of packing at all. */
        const height = Math.min(
          thickness,
          Math.max(1, (layout.band.band - markGap * (row.lanes - 1)) / row.lanes)
        );
        const group = height * row.lanes + markGap * (row.lanes - 1);
        const top = layout.plot.top + layout.categoryPx(index) - group / 2 + height / 2;

        row.spans.forEach((one, at) => {
          // A span wholly outside a pinned `min` or `max` is not drawn, so it is
          // not something the arrow keys can stop on either.
          if (!one || one.to < layout.scale.min || one.from > layout.scale.max) {
            return;
          }

          const from = layout.valuePx(one.from);
          const to = layout.valuePx(one.to);

          list.push({
            series: index,
            index: at,
            x: (from + to) / 2,
            y: top + one.lane * (height + markGap),
            r: height / 2,
            // A box and not a disc: a fortnight is two hundred pixels of bar
            // whose centre the pointer may never go near.
            rx: Math.max(0, (to - from) / 2),
            ry: height / 2
          });
        });
      });

      return list;
    },
    [rows, thickness]
  );

  /* A reference on the time axis is a moment, a deadline or today, and is
     written as one in the list a screen reader reads under the table, to the
     precision a span's ends are. */
  const formatReference = React.useCallback(
    (value: number) => formatTimeValue(value, spanUnit(scale.unit), intlLocale, clock),
    [scale.unit, intlLocale, clock]
  );

  const markTooltip = React.useCallback(
    (mark: ChartMark) => {
      const one = spans[mark.series]?.[mark.index];

      if (!one) {
        return null;
      }

      const items: ChartTooltipItem[] = [
        {
          seriesIndex: mark.series,
          name: names[mark.series],
          color: one.color ?? colors[mark.series],
          // A duration, which is the one number a span has. It is what a
          // caller's own `tooltip.render` gets handed.
          value: one.to - one.from,
          formatted: `${formatTimeValue(one.from, spanUnit(scale.unit), intlLocale, clock)} – ${formatTimeValue(
            one.to,
            spanUnit(scale.unit),
            intlLocale,
            clock
          )}`
        }
      ];

      // The span names itself when it can, and the row is then the second line
      // rather than a repeat of the first.
      // A caller's own `tooltip.render` is handed the row, which is what the
      // frame's categories are; the span's index is only its place on it.
      return {
        heading: one.span.label ?? names[mark.series],
        items,
        index: mark.series,
        category: names[mark.series]
      };
    },
    [spans, names, colors, scale.unit, intlLocale, clock]
  );

  return (
    <CartesianChart
      {...props}
      series={filler}
      categories={names}
      size={size}
      density={density}
      locale={locale}
      // The rows run down the side and time runs along the bottom, which is a
      // bar chart on its side. `xAxis` is still the category axis and `yAxis`
      // still the value one, exactly as on every other chart.
      horizontal
      scale={scale}
      references={references}
      // Out of the type, and kept out of the frame for a caller who passes
      // them anyway from JavaScript.
      brush={undefined}
      secondaryAxis={undefined}
      format={undefined}
      xAxis={xAxis}
      yAxis={{ tickFormat: (_value, index) => tickTexts[index] ?? '', ...yAxis }}
      // A Gantt's rows are its axis; a legend would restate them one per line.
      legend={false}
      bandRatio={barBandRatio[density]}
      marks={marks}
      markTooltip={markTooltip}
      formatReference={formatReference}
      summary={summary}
      exportRows={() => timelineRows(names, series, spans, xAxis?.label, words)}
      table={(id) => (
        <TimelineTable
          id={id}
          names={names}
          series={series}
          spans={spans}
          unit={spanUnit(scale.unit)}
          clock={clock}
          label={props.label}
          corner={xAxis?.label}
          locale={locale}
        />
      )}
    >
      {(context) => <Spans context={context} spans={spans} colors={colors} rounded={rounded} />}
    </CartesianChart>
  );
}

/** A span, once its two ends are numbers and it knows which lane it is in. */
type Placed = {
  from: number;
  to: number;
  /** Which sub-lane of its row, for a row that does two things at once. */
  lane: number;
  color?: string;
  span: NebaTimelinePoint;
} | null;

/**
 * One row's spans, placed, with the overlapping ones moved onto lanes of their
 * own.
 *
 * A row that is doing two things at once is the ordinary case on a Gantt, and
 * drawing the second bar on top of the first turns two facts into one smudge.
 * The packing is the greedy one every scheduler uses: walk the spans in start
 * order and drop each into the first lane whose last one has finished. It is
 * optimal for intervals, and it leaves a row with no overlaps in a single lane
 * — so the common row is exactly as thick as it was.
 *
 * Lanes are assigned in *start* order and stored against the span's original
 * index, because the order the data was written in is the order the arrow keys
 * walk and that must not be reshuffled by a layout decision.
 */
function packRow(row: NebaTimelineSeries): { spans: Placed[]; lanes: number } {
  const spans: Placed[] = row.data.map((span) => {
    const from = toNumber(span.start);
    const to = toNumber(span.end);

    // Either way round. A span the caller wrote backwards is a typo, and
    // drawing it as a bar of negative width is a blank row.
    return from === null || to === null
      ? null
      : {
          from: Math.min(from, to),
          to: Math.max(from, to),
          lane: 0,
          color: span.color ? resolveColor(span.color) : undefined,
          span
        };
  });

  const ends: number[] = [];

  spans
    .map((one, index) => ({ one, index }))
    .filter((entry): entry is { one: NonNullable<Placed>; index: number } => Boolean(entry.one))
    .sort((a, b) => a.one.from - b.one.from)
    .forEach(({ one }) => {
      const free = ends.findIndex((end) => end <= one.from);
      const lane = free === -1 ? ends.length : free;

      ends[lane] = one.to;
      one.lane = lane;
    });

  return { spans, lanes: Math.max(1, ends.length) };
}

interface SpansProps {
  context: CartesianContext;
  spans: readonly (readonly Placed[])[];
  colors: readonly string[];
  rounded: boolean;
}

/** A span, laid out: the rectangle drawn for it, and what it is filled with. */
interface PlacedSpan {
  key: string;
  series: number;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  fill: string;
}

/**
 * How many spans one memoised run draws — BarChart's `barRun`. The pointer
 * moving from one span to the next changes two of them, and only the runs
 * holding those are drawn again.
 */
const spanRun = 64;

/**
 * The bars, and the only part of a TimelineChart that is not the shared frame.
 *
 * Drawn as rectangles rather than through `barPath`, which is the one place
 * this differs from a BarChart and is not an omission: `barPath` rounds the
 * data end and leaves the baseline end square, because a bar that is soft where
 * it meets the axis has lost the exact moment it starts. A span meets no axis.
 * Both of its ends are data, so both of them round.
 *
 * Laid out once per layout, and drawn in runs with only the active span's key
 * handed down, so the pointer moving from span to span draws the two runs it
 * left and reached rather than every bar on the chart.
 */
function Spans({ context, spans, colors, rounded }: SpansProps) {
  const { marks, activeMark, plot } = context;
  const radius = rounded ? barRadius : 0;

  const runs = React.useMemo(() => {
    const placed: PlacedSpan[] = [];

    for (const mark of marks) {
      const one = spans[mark.series]?.[mark.index];

      if (!one) {
        continue;
      }

      const half = mark.rx ?? mark.r;
      const height = (mark.ry ?? mark.r) * 2;

      /* Cut to the plot rather than to the data. A caller who pinned `min` to
         this quarter still has work that began last one, and a bar that stops
         at the edge says there is more of it off the side; one drawn past the
         edge says the axis is wrong. A zero-width span keeps a hairline, so a
         milestone is still something on the row. */
      const left = Math.max(plot.left, mark.x - half);
      const right = Math.min(plot.left + plot.width, mark.x + half);

      if (right < plot.left || left > plot.left + plot.width) {
        continue;
      }

      const width = Math.max(1, right - left);

      placed.push({
        key: `${mark.series}-${mark.index}`,
        series: mark.series,
        index: mark.index,
        x: left,
        y: mark.y - height / 2,
        width,
        height,
        rx: Math.min(radius, width / 2, height / 2),
        fill: one.color ?? colors[mark.series]
      });
    }

    const list: PlacedSpan[][] = [];

    for (let at = 0; at < placed.length; at += spanRun) {
      list.push(placed.slice(at, at + spanRun));
    }

    return list;
  }, [marks, spans, colors, plot, radius]);

  const activeKey = activeMark ? `${activeMark.series}-${activeMark.index}` : null;

  return (
    <g>
      {runs.map((run, at) => (
        <SpanRun
          key={at}
          spans={run}
          active={activeKey !== null && run.some((one) => one.key === activeKey) ? activeKey : null}
        />
      ))}
    </g>
  );
}

/** A run of spans, drawn again only when something in it changes. */
const SpanRun = React.memo(function SpanRun({
  spans,
  active
}: {
  spans: readonly PlacedSpan[];
  /** The key of the span under the pointer, when it is one of these. */
  active: string | null;
}) {
  return (
    <>
      {spans.map((one) => (
        <rect
          key={one.key}
          x={one.x}
          y={one.y}
          width={one.width}
          height={one.height}
          rx={one.rx}
          fill={one.fill}
          opacity={one.key === active ? 1 : 0.92}
          className={markTransitionClasses}
        />
      ))}
    </>
  );
});

interface TableProps {
  id: string;
  names: readonly string[];
  series: readonly NebaTimelineSeries[];
  spans: readonly (readonly Placed[])[];
  unit: TimeScale['unit'];
  clock: boolean;
  label?: string;
  corner?: React.ReactNode;
  locale?: string;
}

/** Whether an instant falls anywhere but on the start of its own day. */
function offMidnight(value: number): boolean {
  const date = new Date(value);

  return date.getTime() !== new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * The precision a span's own dates are written at: the axis' unit, but never
 * coarser than a day. A fortnight on an axis that ticks in months was written
 * `Mar 2025 – Mar 2025`, which says nothing about when it ran.
 */
function spanUnit(
  unit: Parameters<typeof formatTimeValue>[1]
): Parameters<typeof formatTimeValue>[1] {
  return unit === 'month' || unit === 'quarter' || unit === 'year' ? 'day' : unit;
}

/**
 * The chart, as the rows of a file: a row per span, as the table has them. The
 * two ends are dates rather than the table's words, so a spreadsheet can sort
 * and subtract them.
 */
/** A label as a cell, when it is text a spreadsheet can hold. */
const plainText = (label: React.ReactNode) =>
  typeof label === 'string' || typeof label === 'number' ? label : null;

function timelineRows(
  names: readonly string[],
  series: readonly NebaTimelineSeries[],
  spans: readonly (readonly ({ from: number; to: number } | null)[])[],
  corner: React.ReactNode,
  words: { title: string; start: string; end: string }
): unknown[][] {
  const titled = series.some((row) => row.data.some((span) => span.label !== undefined));

  return [
    [
      typeof corner === 'string' ? corner : '',
      ...(titled ? [words.title] : []),
      words.start,
      words.end
    ],
    ...spans.flatMap((row, index) =>
      row.map((one, at) => [
        names[index],
        ...(titled ? [plainText(series[index].data[at]?.label)] : []),
        one ? new Date(one.from) : null,
        one ? new Date(one.to) : null
      ])
    )
  ];
}

/**
 * The chart, as a table — a row per span rather than the frame's grid.
 *
 * Two rows of a Gantt have no columns in common: the third thing on one row and
 * the third thing on another are unrelated, so filing them side by side would
 * be inventing a relationship. Each span gets a line of its own, under the name
 * of the row it belongs to.
 */
const TimelineTable = React.memo(function TimelineTable({
  id,
  names,
  series,
  spans,
  unit,
  clock,
  label,
  corner,
  locale
}: TableProps) {
  const words = useMessages(chartMessages, locale);
  const intlLocale = useIntlLocale(locale);
  const titled = series.some((row) => row.data.some((span) => span.label !== undefined));
  /* How many spans there are in all. A table row per span, so past
     `deferredTablePoints` the body fills in after the first paint — see
     `useDeferredRows`. */
  const count = spans.reduce((total, row) => total + row.length, 0);
  const { shown, run } = useDeferredRows({ rows: count, points: count, columns: titled ? 4 : 3 });

  /* The table rows from `from` up to `to`, counted across every row of the
     chart: the part of each one's spans that falls inside that stretch. */
  const draw = React.useCallback(
    (from: number, to: number) => {
      let start = 0;

      return spans.flatMap((row, index) => {
        const first = Math.max(0, from - start);
        const last = Math.min(row.length, to - start);

        start += row.length;

        return row.slice(first, Math.max(first, last)).map((one, offset) => {
          const at = first + offset;

          return (
            <tr key={`${index}-${at}`}>
              <th scope="row">{names[index]}</th>
              {titled ? <td>{series[index].data[at]?.label ?? ''}</td> : null}
              <td>{one ? formatTimeValue(one.from, unit, intlLocale, clock) : ''}</td>
              <td>{one ? formatTimeValue(one.to, unit, intlLocale, clock) : ''}</td>
            </tr>
          );
        });
      });
    },
    [spans, names, series, titled, unit, intlLocale, clock]
  );

  return (
    <table id={id} className={chartTableClasses} aria-busy={shown < count ? true : undefined}>
      {label ? <caption>{label}</caption> : null}
      <thead>
        <tr>
          <th scope="col">{corner ?? ''}</th>
          {titled ? <th scope="col">{words.title}</th> : null}
          <th scope="col">{words.start}</th>
          <th scope="col">{words.end}</th>
        </tr>
      </thead>
      <tbody>{tableRuns(shown, run, draw)}</tbody>
    </table>
  );
});
