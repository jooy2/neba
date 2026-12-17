'use client';

import * as React from 'react';
import {
  chartTableClasses,
  ChartExport,
  exportLabel,
  ChartScaleLegend,
  ChartStatus,
  ChartSummary,
  ChartSurface,
  ChartTooltipPanel,
  markTransitionClasses,
  summarise,
  tableRuns,
  type ChartTooltipItem,
  useDeferredRows,
  useMeasuredWidth,
  useReleaseOutside,
  chartHeight,
  initialWidthFor,
  useMeasuredHeight
} from '../../internal/chart-frame.js';
import {
  categoryAt,
  chartFontSizes,
  compactNumber,
  formatCategory,
  markGap,
  rampFill,
  rampInk,
  rampStep,
  rampSteps,
  squarify,
  textWidth,
  toValues,
  truncate,
  turnedAxis,
  type ChartScaleKind,
  type ChartValue
} from '../../internal/chart.js';
import { numberFormatter } from '../../internal/format.js';
import { cx, metaTextClasses } from '../../internal/styles.js';
import { chartMessages, emptyMessages, useMessages } from '../../internal/i18n.js';
import type {
  NebaChartAxis,
  NebaChartCategory,
  NebaChartLegend,
  NebaChartSeries,
  NebaChartTooltip
} from '../../types.js';
import type { ChartBaseProps } from '../../internal/chart-frame.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale } from '../../internal/media.js';

/** The corner radius of a cell. Small — a tile is a block, not a chip. */
const cellRadius = 3;

export interface HeatmapChartProps extends Omit<ChartBaseProps, 'legend'> {
  /**
   * The rows. Each series is a row of the grid or a group of the treemap, and
   * each datum a cell or a tile.
   *
   * `y` is the magnitude and `x` names the column. A `null` is a gap: the cell
   * is left as surface rather than drawn as the bottom of the scale, because
   * "nothing happened" and "the least of anything" are not the same reading.
   */
  series: readonly NebaChartSeries[];
  /** The column names. Points may carry their own `x` instead. */
  categories?: readonly NebaChartCategory[];
  /**
   * - `grid` — a cell per row and column, which is the shape for two
   *   categorical axes and one magnitude: hours against weekdays, a cohort
   *   against a week.
   * - `treemap` — a tile per datum, sized by its share and packed to fill the
   *   box. For parts of a whole where the parts are grouped and there are more
   *   of them than a [PieChart](./pie-chart) can hold.
   * @default 'grid'
   */
  shape?: 'grid' | 'treemap';
  /**
   * How the magnitude is coloured.
   *
   * - `sequential` — one hue, pale to deep. The default, and right whenever
   *   more is simply more.
   * - `diverging` — two hues either side of a neutral, for a value with a
   *   *middle* that means something: over and under target, gained and lost.
   *   Reached for on a plain magnitude it invents a boundary the data has none
   *   of.
   * @default 'sequential'
   */
  scale?: ChartScaleKind;
  /** Where a `diverging` scale turns over. @default 0 */
  midpoint?: number;
  /** Where the scale starts and ends. Taken from the data otherwise. */
  min?: number;
  max?: number;
  /**
   * Writes each cell's value on it, where the cell is big enough for the text
   * to fit with room either side. A label that does not fit is dropped rather
   * than clipped — the tooltip and the table still have it.
   * @default 'none'
   */
  valueLabels?: 'none' | 'all';
  /** Where the scale legend sits. `false` leaves it off. */
  legend?: boolean | Pick<NebaChartLegend, 'side' | 'align'>;
  /**
   * The column axis — the names along the bottom of a `grid`.
   *
   * Both of a heatmap's axes are **category** axes: what the magnitude is drawn
   * on is the colour ramp, which the scale legend describes rather than an
   * axis. So `min`, `max`, `tickCount` and `grid` mean nothing here and are not
   * read; the chart's own `min` and `max` are the ones that set the ramp.
   * `hidden`, `label`, `tickFormat`, `tickAngle` and `thickness` all work.
   *
   * A `treemap` names its tiles on their own faces, so it has no axes and reads
   * neither of these.
   */
  xAxis?: NebaChartAxis;
  /**
   * The row axis — the names down the side of a `grid`. The same five fields as
   * `xAxis`, less `tickAngle`: a row already has a line of its own, and turning
   * its name would take room it is not short of.
   */
  yAxis?: NebaChartAxis;
}

/**
 * A magnitude per cell, coloured rather than measured.
 *
 * Two shapes of the same idea. A `grid` is the one to reach for when both axes
 * are categorical and the question is *where* — which hour of which day, which
 * cohort in which week; a bar chart of the same data would be forty bars nobody
 * can scan. A `treemap` is for parts of a whole with more parts than a
 * [PieChart](./pie-chart) can hold, and it is the same component because the
 * data is the same shape: a row of a heatmap and a group of a treemap are both
 * a named series of named magnitudes.
 *
 * Colour here encodes *size* and not identity, so it comes off a one-hue ramp
 * rather than off the categorical palette — a heatmap in eight hues says its
 * cells are eight unrelated things.
 */
export function HeatmapChart(rawProps: HeatmapChartProps) {
  const {
    series,
    categories,
    shape = 'grid',
    scale = 'sequential',
    midpoint = 0,
    min,
    max,
    valueLabels = 'none',
    xAxis,
    yAxis,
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

  const [active, setActive] = React.useState<{ row: number; index: number } | null>(null);

  useReleaseOutside(hostRef, active !== null, () => setActive(null));

  const summaryId = React.useId();

  /* Keyed on what the options say rather than on their identity, for the
     frame's reason: `format` is usually a literal in the JSX, and a formatter
     rebuilt with each render of the parent would draw the hidden table again
     with it. */
  const formatKey = format ? JSON.stringify(format) : '';
  const formatValue = React.useCallback(
    (value: number) =>
      format ? numberFormatter(intlLocale, format).format(value) : compactNumber(value, intlLocale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [formatKey, intlLocale]
  );

  const values = React.useMemo(() => toValues(series), [series]);

  const columns = values.reduce((most, row) => Math.max(most, row.length), 0);
  const labels = React.useMemo(
    () => Array.from({ length: columns }, (_, index) => categoryAt(index, categories, values)),
    [columns, categories, values]
  );
  /* Memoised because `rowNames` below depends on it, and a fresh array here
     would make that memo miss on every render — putting a `truncate` over every
     row name back on the render path, which is what it exists to stay off. */
  const names = React.useMemo(
    () => series.map((row, index) => row.name ?? `${index + 1}`),
    [series]
  );

  /* The scale, over every cell. One ladder for the whole chart and not one per
     row: the colour of a cell has to mean the same number wherever it is, which
     is the entire promise a heatmap makes. */
  const extent = React.useMemo(() => {
    let low = Infinity;
    let high = -Infinity;
    let seen = false;

    for (const row of values) {
      for (const cell of row) {
        if (cell.value === null) {
          continue;
        }

        seen = true;
        low = Math.min(low, cell.value);
        high = Math.max(high, cell.value);
      }
    }

    return seen ? { min: low, max: high } : null;
  }, [values]);

  const low = min ?? extent?.min ?? 0;
  const high = max ?? extent?.max ?? 1;

  const stepOf = React.useCallback(
    (value: number) => rampStep(value, low, high, scale, midpoint),
    [low, high, scale, midpoint]
  );

  const measuredHeight = useMeasuredHeight(hostRef, typeof height === 'string');
  const plotHeight = chartHeight(height, size, measuredHeight);
  const fontSize = chartFontSizes[size];

  const legendOptions = legend === true || legend === undefined || legend === false ? {} : legend;
  const showLegend = legend !== false;
  const legendSide = legendOptions.side ?? 'bottom';

  const tooltipOptions: NebaChartTooltip =
    tooltip === false ? { mode: 'none' } : tooltip === true || tooltip === undefined ? {} : tooltip;
  const tooltipOff = tooltipOptions.mode === 'none';

  const nothing = extent === null || columns === 0 || series.length === 0;

  /* The two bands the names take out of the box, measured from the names
     themselves. A treemap has neither: its tiles are named on their own faces,
     which is the trade it makes for filling the box edge to edge.

     The row band is capped at a quarter of the width. A grid that hands a third
     of itself to a column of words has stopped being a grid, and a name that
     does not fit is cut — the tooltip and the table both still have it whole. */
  const rowFormat = yAxis?.tickFormat;
  const rows = shape === 'treemap' || yAxis?.hidden;
  const rowNames = React.useMemo(() => {
    if (rows || width <= 0) {
      return { texts: [] as string[], band: 0 };
    }

    const room = Math.min(150, width * 0.25);
    const texts = names.map((name, index) =>
      truncate(rowFormat ? String(rowFormat(name, index)) : name, room, fontSize)
    );

    return {
      texts,
      band: texts.reduce((most, text) => Math.max(most, textWidth(text, fontSize)), 0) + 10
    };
  }, [rows, names, rowFormat, width, fontSize]);

  /* How far the column names are turned, and every measurement that follows
     from it. The same arithmetic a cartesian chart's category axis uses, which
     is why it is in `chart.ts` rather than in either of them. */
  const columnAngle = shape === 'treemap' ? 0 : xAxis?.tickAngle;
  const turn = React.useMemo(() => turnedAxis(columnAngle, fontSize), [columnAngle, fontSize]);

  /* The column labels, and one stride for all of them. Measured per label, a
     short `Mar 9` kept a smaller stride than the `Mar 10` beside it, so the
     two were both drawn and ran into each other. The widest decides. */
  const columnFormat = xAxis?.tickFormat;
  const columnTexts = React.useMemo(
    () =>
      labels.map((category, index) =>
        columnFormat ? String(columnFormat(category, index)) : formatCategory(category, intlLocale)
      ),
    [labels, columnFormat, intlLocale]
  );
  /* Turned, a name may run as deep as the band will take — capped, because a
     grid that hands two fifths of itself to a column of words has stopped
     being a grid. Flat it is never cut at all: the stride drops the labels
     that do not fit instead, which is the answer a heatmap has always given. */
  const columnRoom = Math.min(140, plotHeight * 0.4);
  const columnCut = React.useMemo(
    () =>
      turn.angle === 0
        ? columnTexts
        : columnTexts.map((text) => truncate(text, turn.cut(columnRoom), fontSize)),
    [columnTexts, turn, columnRoom, fontSize]
  );
  const widestColumn = columnCut.reduce(
    (most, text) => Math.max(most, textWidth(text, fontSize)),
    0
  );

  const axisNameBand = fontSize + 6;
  const columnBand =
    shape === 'treemap' || xAxis?.hidden
      ? 0
      : turn.depth(widestColumn) + 8 + (xAxis?.label ? axisNameBand : 0);
  /* A row axis' name goes along the top of the box rather than turned on its
     side, which is the arrangement the cartesian charts make for the same
     reason: a name read sideways is not read at a glance. */
  const namesRows = Boolean(yAxis?.label) && !rows;
  /* And the room the export button takes, for the frame's reason: a grid fills
     its box edge to edge, so a button in the corner would be laid over a cell
     rather than over the air a cartesian plot keeps up there. */
  const top = (namesRows ? axisNameBand + 2 : 0) + (exportable ? 20 : 0);

  const plot = {
    left: yAxis?.thickness ?? rowNames.band,
    top,
    width: Math.max(0, width - (yAxis?.thickness ?? rowNames.band)),
    height: Math.max(0, plotHeight - (xAxis?.thickness ?? columnBand) - top)
  };

  /* Where each cell goes. A grid divides the box evenly and a treemap packs it,
     and past that the two are one drawing — the same fill, the same ink, the
     same label rule — which is what makes them one component. */
  const cells = React.useMemo(() => {
    if (plot.width <= 0 || plot.height <= 0) {
      return [] as Cell[];
    }

    if (shape === 'treemap') {
      const flat: { row: number; index: number; cell: ChartValue }[] = [];

      values.forEach((row, at) =>
        row.forEach((cell, index) => {
          if (cell.value !== null) {
            flat.push({ row: at, index, cell });
          }
        })
      );

      // A tile's *area* is its share, so a negative has no area to be. It stays
      // in the table and off the picture, which is the honest half of each.
      return squarify(
        flat.map((one) => Math.max(0, one.cell.value ?? 0)),
        plot.width,
        plot.height
      ).map((tile) => ({
        row: flat[tile.index].row,
        index: flat[tile.index].index,
        cell: flat[tile.index].cell,
        x: plot.left + tile.x,
        y: plot.top + tile.y,
        width: tile.width,
        height: tile.height
      }));
    }

    const rowHeight = plot.height / Math.max(1, series.length);
    const cellWidth = plot.width / Math.max(1, columns);
    const list: Cell[] = [];

    values.forEach((row, at) =>
      row.forEach((cell, index) => {
        if (cell.value === null) {
          return;
        }

        list.push({
          row: at,
          index,
          cell,
          x: plot.left + index * cellWidth,
          y: plot.top + at * rowHeight,
          width: cellWidth,
          height: rowHeight
        });
      })
    );

    return list;
  }, [shape, values, series.length, columns, plot.left, plot.top, plot.width, plot.height]);

  /** What a tile calls itself: its own column name, not its group's. */
  const cellName = React.useCallback(
    (one: Cell) =>
      formatCategory(
        one.cell.x ?? categories?.[one.index] ?? labels[one.index] ?? one.index,
        intlLocale
      ),
    [categories, labels, intlLocale]
  );

  /* The hidden table's columns. A grid's are its categories, in place. A
     treemap's groups each name their own tiles, so its columns are every name
     any group uses, in the order they first appear, and each value goes under
     its own name rather than under whatever the first group had at its index. */
  const table = React.useMemo(() => {
    const points = values.reduce((total, row) => total + row.length, 0);

    if (shape !== 'treemap') {
      return {
        heads: labels.map((category) => formatCategory(category, intlLocale)),
        rows: values.map((row) => labels.map((_, index) => row[index])),
        points
      };
    }

    const heads: string[] = [];
    const columnOf = new Map<string, number>();

    const rows = values.map((row) => {
      const out: (ChartValue | undefined)[] = [];

      row.forEach((cell, index) => {
        const head = formatCategory(
          cell.x ?? categories?.[index] ?? labels[index] ?? index,
          intlLocale
        );
        let column = columnOf.get(head);

        if (column === undefined) {
          column = heads.length;
          columnOf.set(head, column);
          heads.push(head);
        }

        out[column] = cell;
      });

      return out;
    });

    return { heads, rows, points };
  }, [shape, labels, values, categories, intlLocale]);

  /* Everything a cell draws, worked out once per layout rather than on every
     render: its fill, its ink and the lines of text that fit on it, each
     already formatted and cut. These were worked out again for every cell
     each time the pointer crossed into a new one — a value formatted, measured
     and cut per cell, for a picture where one cell changed — which on a grid
     of forty rows by sixty columns was 16 ms a move under a fourfold CPU
     slowdown, and 26 ms at worst. */
  const isTreemap = shape === 'treemap';
  const drawn = React.useMemo(() => {
    const list: DrawnCell[] = [];

    for (const one of cells) {
      // The 2px between two cells is the surface showing through and never a
      // stroke, exactly as it is between two bars.
      const w = Math.max(0, one.width - markGap);
      const h = Math.max(0, one.height - markGap);

      if (w <= 0 || h <= 0) {
        continue;
      }

      const step = stepOf(one.cell.value ?? 0);

      /* A tile says what it is and a cell says how much. On the grid the two
         coordinates are already written down the side and along the bottom,
         so the only thing left to write is the number; on a treemap nothing is
         written anywhere else, so the name comes first and the value only if
         there is still room under it. */
      const value = valueLabels === 'all' ? formatValue(one.cell.value ?? 0) : '';
      const lines = isTreemap
        ? valueLabels === 'all'
          ? [cellName(one), value]
          : [cellName(one)]
        : valueLabels === 'all'
          ? [value]
          : [];

      list.push({
        key: `${one.row}-${one.index}`,
        row: one.row,
        index: one.index,
        x: one.x,
        y: one.y,
        width: one.width,
        height: one.height,
        w,
        h,
        fill: one.cell.color ?? rampFill(step, scale),
        ink: one.cell.color ? 'var(--neba-surface)' : rampInk(step, scale),
        lines: lines
          .filter((line) => fits(line, w, h / lines.length, fontSize))
          .map((line) => truncate(line, one.width - 8, fontSize))
      });
    }

    return list;
  }, [cells, stepOf, scale, valueLabels, formatValue, isTreemap, cellName, fontSize]);

  /* The cells in blocks, so the pointer moving from one cell to the next draws
     the block it left and the block it entered rather than every cell — the
     arrangement a ScatterChart's marks are drawn in. */
  const blocks = React.useMemo(() => {
    const list: DrawnCell[][] = [];

    for (let at = 0; at < drawn.length; at += cellBlock) {
      list.push(drawn.slice(at, at + cellBlock));
    }

    return list;
  }, [drawn]);
  const blockOf = React.useMemo(() => {
    const map = new Map<string, DrawnCell[]>();

    for (const block of blocks) {
      for (const one of block) {
        map.set(one.key, block);
      }
    }

    return map;
  }, [blocks]);

  const activeKey = active === null ? null : `${active.row}-${active.index}`;
  const activeBlock = activeKey === null ? undefined : blockOf.get(activeKey);

  /* One listener on the drawing rather than one per cell. Each cell carries its
     two coordinates, and the pointer arriving on one is the same moment the
     cell's own `pointerenter` was: the text on a cell lets presses through, so
     the target is always the cell itself. */
  const onCellOver = (event: React.PointerEvent<SVGSVGElement>) => {
    const target = event.target as Element;
    const row = target.getAttribute('data-row');
    const index = target.getAttribute('data-index');

    if (row === null || index === null) {
      return;
    }

    if (active?.row !== Number(row) || active?.index !== Number(index)) {
      setActive({ row: Number(row), index: Number(index) });
    }
  };

  const hovered =
    active === null
      ? null
      : (cells.find((one) => one.row === active.row && one.index === active.index) ?? null);

  /* One row, with no name on it. The heading already says which cell this is —
     both of its coordinates — so a name here would print one of them twice. */
  const items: ChartTooltipItem[] =
    hovered === null
      ? []
      : [
          {
            seriesIndex: hovered.row,
            color: hovered.cell.color ?? rampFill(stepOf(hovered.cell.value ?? 0), scale),
            value: hovered.cell.value,
            formatted: formatValue(hovered.cell.value ?? 0),
            label: hovered.cell.label
          }
        ];

  const steps = Array.from({ length: rampSteps }, (_, step) => rampFill(step, scale));

  /* The sheet, which is the hidden table: a treemap's columns are every name
     any group uses, a grid's are its categories in place. Read across the
     heads, as the table is: a treemap's group is only as long as the last name
     it uses, and a row that stopped there was a row a cell short. */
  const exportRows = () => [
    ['', ...table.heads],
    ...table.rows.map((row, at) => [
      names[at],
      ...table.heads.map((_, index) => row[index]?.value ?? null)
    ])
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
        showLegend && !nothing ? (
          <ChartScaleLegend
            steps={steps}
            from={formatValue(scale === 'diverging' ? -reach(low, high, midpoint) + midpoint : low)}
            to={formatValue(scale === 'diverging' ? reach(low, high, midpoint) + midpoint : high)}
            middle={scale === 'diverging' ? formatValue(midpoint) : undefined}
            align={legendOptions.align ?? 'center'}
            vertical={legendSide === 'left' || legendSide === 'right'}
            size={size}
          />
        ) : null
      }
      table={
        nothing ? null : (
          <HeatmapTable
            id={tableId}
            caption={label}
            heads={table.heads}
            rows={table.rows}
            names={names}
            points={table.points}
            format={formatValue}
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
        // A touch leaves as it lifts; a tap pins the cell until a press
        // elsewhere, which `useReleaseOutside` handles.
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') {
            setActive(null);
          }
        }}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          if (tooltipOff || cells.length === 0) {
            return;
          }

          const at =
            active === null
              ? -1
              : cells.findIndex((one) => one.row === active.row && one.index === active.index);

          // On a grid the vertical arrows keep the column and change the row,
          // skipping a row whose cell in that column is a gap. A treemap has no
          // columns to keep, so every arrow walks its tiles largest first.
          const vertical = shape !== 'treemap' && at !== -1;
          const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';

          if (vertical && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            const here = cells[at];
            const below = event.key === 'ArrowDown';
            const next = cells
              .filter(
                (one) =>
                  one.index === here.index && (below ? one.row > here.row : one.row < here.row)
              )
              .sort((a, b) => (below ? a.row - b.row : b.row - a.row))[0];

            if (next) {
              setActive({ row: next.row, index: next.index });
            }
          } else if (forward || event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            const next = forward
              ? cells[Math.min(cells.length - 1, at + 1)]
              : cells[Math.max(0, (at === -1 ? cells.length : at) - 1)];

            setActive({ row: next.row, index: next.index });
          } else if (event.key === 'Escape') {
            // Only a reading is dismissed; with none, Escape belongs to
            // whatever the chart sits in, such as a dialog.
            if (active === null) {
              return;
            }

            setActive(null);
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
        ) : width > 0 ? (
          <svg
            width={width}
            height={plotHeight}
            viewBox={`0 0 ${width} ${plotHeight}`}
            aria-hidden="true"
            className="block"
            onPointerOver={tooltipOff ? undefined : onCellOver}
          >
            {blocks.map((block, at) => (
              <CellBlock
                key={at}
                cells={block}
                active={block === activeBlock ? activeKey : null}
                treemap={isTreemap}
                fontSize={fontSize}
              />
            ))}

            {/* The grid's two axes. Names down the side and along the bottom,
                each in a band of its own — written over the cells they would be
                unreadable, and a heatmap's cells are the one thing on the page
                with no spare contrast to lend. */}
            {shape === 'grid' && !yAxis?.hidden
              ? rowNames.texts.map((text, index) => (
                  <text
                    key={`row-${index}`}
                    x={plot.left - 8}
                    y={plot.top + ((index + 0.5) * plot.height) / Math.max(1, series.length)}
                    textAnchor="end"
                    dominantBaseline="central"
                    fontSize={fontSize}
                    fill="var(--neba-muted-fg)"
                  >
                    {text}
                  </text>
                ))
              : null}

            {shape === 'grid' && !xAxis?.hidden
              ? columnCut.map((text, index) => {
                  const slot = plot.width / Math.max(1, columns);
                  /* Every nth, chosen so the labels clear each other. Turned,
                     what one of them needs along the axis stops depending on
                     how long the name is, which is what fits them all in. */
                  const stride = Math.max(
                    1,
                    Math.ceil(turn.room(widestColumn) / Math.max(1, slot))
                  );

                  if (index % stride !== 0) {
                    return null;
                  }

                  const at = plot.left + (index + 0.5) * slot;
                  const baseline = plot.top + plot.height + turn.offset - 6;

                  return (
                    <text
                      key={`col-${index}`}
                      x={at}
                      y={baseline}
                      textAnchor={turn.anchor}
                      transform={
                        turn.angle === 0 ? undefined : `rotate(${turn.angle} ${at} ${baseline})`
                      }
                      dominantBaseline={turn.angle === 0 ? undefined : 'central'}
                      fontSize={fontSize}
                      fill="var(--neba-muted-fg)"
                    >
                      {text}
                    </text>
                  );
                })
              : null}

            {/* The axis names, in the bands reserved for them: the row axis'
                along the top of the box where the plot starts, and the column
                axis' under its labels at the far end. */}
            {namesRows ? (
              <text
                x={plot.left}
                y={fontSize + 2}
                textAnchor="start"
                fontSize={fontSize}
                fill="var(--neba-muted-fg)"
                fontWeight={500}
              >
                {yAxis?.label}
              </text>
            ) : null}
            {shape === 'grid' && xAxis?.label && !xAxis.hidden ? (
              <text
                x={plot.left + plot.width}
                y={plot.top + plot.height + turn.depth(widestColumn) + fontSize + 8}
                textAnchor="end"
                fontSize={fontSize}
                fill="var(--neba-muted-fg)"
                fontWeight={500}
              >
                {xAxis.label}
              </text>
            ) : null}
          </svg>
        ) : null}

        {hovered && !tooltipOff ? (
          tooltipOptions.render ? (
            <div
              className="pointer-events-none absolute z-10"
              style={{ left: hovered.x + hovered.width / 2, top: hovered.y }}
            >
              {tooltipOptions.render({
                index: hovered.index,
                category: hovered.cell.x ?? labels[hovered.index] ?? hovered.index,
                items
              })}
            </div>
          ) : (
            <ChartTooltipPanel
              // Both coordinates, which is what a cell *is*. The row underneath
              // then has only the number left to carry.
              heading={`${names[hovered.row]} · ${cellName(hovered)}`}
              items={items}
              x={hovered.x + hovered.width / 2}
              y={hovered.y}
              flip={hovered.x + hovered.width / 2 > width * 0.6}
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
          {...summarise(values, formatValue)}
        />
      )}

      {/* Only where there is a crosshair to report — see `ChartStatus`. */}
      {tooltipOff ? null : (
        <ChartStatus
          heading={hovered ? `${names[hovered.row]} · ${cellName(hovered)}` : undefined}
          items={items}
        />
      )}
    </ChartSurface>
  );
}

interface TableProps {
  id: string;
  caption?: string;
  /** The column names, already written. */
  heads: readonly string[];
  /** A row per series, with each cell under its own column. */
  rows: readonly (readonly (ChartValue | undefined)[])[];
  names: readonly string[];
  /** How many cells the chart holds, which decides whether the body waits. */
  points: number;
  format: (value: number) => string;
}

/**
 * The heatmap, as a table: a row per series and a column per name.
 *
 * Memoised for `ChartDataTable`'s reason. It is built in the same render that
 * holds the hovered cell, so without this every cell of it was reconciled again
 * each time the pointer crossed into a new one. Past `deferredTablePoints` its
 * body fills in after the first paint — see `useDeferredRows`.
 */
const HeatmapTable = React.memo(function HeatmapTable({
  id,
  caption,
  heads,
  rows,
  names,
  points,
  format
}: TableProps) {
  const { shown, run } = useDeferredRows({
    rows: rows.length,
    points,
    columns: heads.length + 1
  });

  const draw = React.useCallback(
    (from: number, to: number) =>
      rows.slice(from, to).map((row, offset) => {
        const at = from + offset;

        return (
          <tr key={at}>
            <th scope="row">{names[at]}</th>
            {heads.map((_, index) => {
              const cell = row[index];

              return (
                <td key={index}>
                  {cell?.label !== undefined
                    ? cell.label
                    : cell?.value === null || cell?.value === undefined
                      ? ''
                      : format(cell.value)}
                </td>
              );
            })}
          </tr>
        );
      }),
    [rows, heads, names, format]
  );

  return (
    <table id={id} className={chartTableClasses} aria-busy={shown < rows.length ? true : undefined}>
      {caption ? <caption>{caption}</caption> : null}
      <thead>
        <tr>
          <th scope="col" />
          {heads.map((head, index) => (
            <th key={index} scope="col">
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{tableRuns(shown, run, draw)}</tbody>
    </table>
  );
});

/** One cell or tile, placed. */
interface Cell {
  row: number;
  index: number;
  cell: ChartValue;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A cell with everything it draws worked out. */
interface DrawnCell {
  key: string;
  row: number;
  index: number;
  /** Its slot, from the layout. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The rectangle drawn in it, once the gap is taken off. */
  w: number;
  h: number;
  fill: string;
  ink: string;
  /** The lines written on it, already formatted and cut to its width. */
  lines: readonly string[];
}

/** How many cells one memoised block draws — ScatterChart's `markBlock`. */
const cellBlock = 128;

interface CellBlockProps {
  cells: readonly DrawnCell[];
  /** The key of the cell under the pointer, when it is one of these. */
  active: string | null;
  treemap: boolean;
  fontSize: number;
}

/** A block of cells, drawn again only when something in it changes. */
const CellBlock = React.memo(function CellBlock({
  cells,
  active,
  treemap,
  fontSize
}: CellBlockProps) {
  return (
    <>
      {cells.map((one) => (
        <g key={one.key}>
          <rect
            // Read by the one listener on the drawing, which is how the
            // pointer arriving on a cell is told which one it is.
            data-row={one.row}
            data-index={one.index}
            x={one.x + markGap / 2}
            y={one.y + markGap / 2}
            width={one.w}
            height={one.h}
            rx={Math.min(cellRadius, one.w / 2, one.h / 2)}
            fill={one.fill}
            opacity={one.key === active ? 1 : 0.94}
            className={markTransitionClasses}
          />
          {one.lines.map((line, row) => (
            <text
              key={row}
              x={one.x + one.width / 2}
              y={one.y + one.height / 2 + (row - (one.lines.length - 1) / 2) * (fontSize + 2)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={fontSize}
              fontWeight={row === 0 ? 500 : 400}
              // Inside a filled mark is the one place a label does not wear a
              // text token. Which of the two it wears is decided per step in
              // `styles.css`, where the step's lightness is known and the
              // answer flips between the themes.
              fill={one.ink}
              opacity={row === 0 ? 1 : 0.85}
              pointerEvents="none"
              className={row === 0 && treemap ? undefined : 'tabular-nums'}
            >
              {line}
            </text>
          ))}
        </g>
      ))}
    </>
  );
});

/** How far the further arm of a diverging scale reaches from its middle. */
function reach(low: number, high: number, midpoint: number): number {
  return Math.max(Math.abs(high - midpoint), Math.abs(midpoint - low));
}

/**
 * Whether a label fits its tile with room either side.
 *
 * Measured before it is placed and dropped when it does not, which is the same
 * rule the pie's share labels follow: a clipped label is worse than a missing
 * one, because a missing one sends the reader to the tooltip and a clipped one
 * sends them nowhere.
 */
function fits(text: string, width: number, height: number, fontSize: number): boolean {
  return (
    height >= fontSize * 1.8 && width >= Math.min(textWidth(text, fontSize), fontSize * 2.5) + 8
  );
}
