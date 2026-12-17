'use client';

import * as React from 'react';
import { Box, type BoxProps } from '../box/Box.js';
import { tableMessages, useMessages } from '../../internal/i18n.js';
import {
  controlTextLeadingClasses,
  cx,
  metaTextClasses,
  paddingXValues,
  ringRestClasses,
  toLength
} from '../../internal/styles.js';
import type { NebaAlign, NebaDensity, NebaSize, NebaSlots } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

/** Which edge the text in a column lines up against. */
export type TableAlign = NebaAlign;

/**
 * A column: its heading, its default width, and how to get a cell out of a row.
 *
 * This is the whole reason Table takes data rather than markup. A `<td>` written
 * out per row can silently disagree with the `<th>` above it about how many
 * there are or what order they come in; a column list cannot.
 */
export interface TableColumn<Row> {
  /**
   * Identifies the column, and — unless `render` says otherwise — names the
   * property to read off each row.
   */
  key: string;
  /** The heading. Defaults to the `key`, which is usually not what you want. */
  label?: React.ReactNode;
  /**
   * The column's default width. A number is pixels; a string is any CSS length
   * (`'30%'`, `'12rem'`, `'minmax(...)'` is not — this is a `<col>`, not a grid).
   *
   * "Default" is meant: the table still balances the columns to fill its width,
   * so this is a starting proportion rather than a guarantee.
   */
  width?: number | string;
  /**
   * Text alignment. Numbers usually want `end` so their digits line up in a
   * column; everything else wants `start`.
   * @default 'start'
   */
  align?: TableAlign;
  /**
   * Renders the cell. Without it the cell is `row[key]` rendered as-is, which
   * covers strings and numbers and nothing else.
   */
  render?: (row: Row, index: number) => React.ReactNode;
}

/**
 * The parts a Table draws behind its root.
 *
 * `className` is the sheet — the Box that scrolls horizontally — and everything
 * tabular is behind it, starting with the `<table>` itself.
 *
 * One caveat, and it is the whole reason the note above `cellStyle` exists: a
 * cell's padding, alignment and background are written as **inline styles**,
 * because `.vp-doc td` and `.prose td` outrank any one-class utility. A class
 * handed to `headCell`, `cell` or `empty` can add anything the component does
 * not already set inline — a font, a border — but to change one of those three
 * it has to be an important one (`p-4!`). A header cell's ink and the empty
 * line's are inline as well and read `--n-cell-ink`, so a class sets that slot:
 * `[--n-cell-ink:var(--neba-fg)]`.
 */
export type TableSlot =
  'table' | 'caption' | 'head' | 'headCell' | 'body' | 'row' | 'cell' | 'empty';

export interface TableProps<Row> extends Omit<
  BoxProps,
  'padded' | 'children' | 'render' | 'title'
> {
  /** The columns, in the order they appear. */
  headers: readonly TableColumn<Row>[];
  /** The rows. */
  items: readonly Row[];
  /**
   * A stable key per row. Defaults to the row's index, which is fine for a
   * static table and wrong for one that sorts or filters.
   */
  getRowKey?: (row: Row, index: number) => React.Key;
  /** Shown above the table, and read out as its accessible name. */
  caption?: React.ReactNode;
  /**
   * Which language the empty state is written in — a BCP 47 tag such as `ko`,
   * `pt-BR` or `zh-Hant`. Unsupported tags fall back to English.
   *
   * `empty` writes the line out instead; this is for the far more common case
   * where the page already knows its own language.
   */
  locale?: string;
  /**
   * What to show instead of rows when `items` is empty. Defaults to the
   * `locale`'s wording for a table with nothing in it.
   */
  empty?: React.ReactNode;
  /**
   * Tints every other row. Useful for a wide table where the eye has to track
   * across; noise on a narrow one.
   * @default false
   */
  striped?: boolean;
  /** Lights the row under the pointer. @default false */
  hoverable?: boolean;
  /**
   * Pins the header while the body scrolls. The sheet the table draws is what
   * scrolls, so its height is limited with `maxHeight`; a height limited on a
   * box around the table scrolls that box, and the header goes with the rows.
   * @default false
   */
  stickyHeader?: boolean;
  /**
   * The tallest the sheet gets before its rows scroll inside it: a number of
   * pixels or any CSS length.
   */
  maxHeight?: number | string;
  /** Makes rows activatable. Also turns on the hover treatment. */
  onRowClick?: (row: Row, index: number) => void;
  /**
   * Class names for the parts behind the root. `className` is the sheet the
   * table scrolls inside; the `<table>` itself is `classNames.table`.
   */
  classNames?: NebaSlots<TableSlot>;
}

/**
 * Row height, as vertical padding — and, like the horizontal track, a raw
 * length rather than a class. See the note on `paddingXValues`.
 */
const cellPaddingYValues: Record<NebaDensity, Record<NebaSize, string>> = {
  default: { xs: '0.25rem', sm: '0.375rem', md: '0.625rem', lg: '0.75rem', xl: '0.875rem' },
  compact: { xs: '0.125rem', sm: '0.25rem', md: '0.375rem', lg: '0.5rem', xl: '0.625rem' }
};

/**
 * Everything a cell is painted with is written inline.
 *
 * This is the one component in the library that has to do that, and the reason
 * is the elements it renders. A Button owns its `<button>`; nobody else styles
 * it. A `<td>` is different — VitePress's `.vp-doc td`, Tailwind Typography's
 * `.prose td` and every CSS framework in existence style table cells by tag
 * name, at two-class specificity that a Tailwind utility of one class cannot
 * outrank. Padding, alignment, backgrounds and the rules between rows all
 * silently lost to the host before this was inline.
 *
 * The ink is in that list, and was the last thing left out of it. `.vp-doc th`
 * sets three declarations and `color` is one of them, so a header written as
 * `text-(--neba-muted-fg)` came out in VitePress's secondary grey — near enough
 * to Neba's own to go unnoticed here, and not near enough anywhere else: under
 * `.prose` a header takes the *heading* colour, which is the one ink on the page
 * chosen to stand out. So the cells read `--n-cell-ink` inline, defaulting to
 * what the part is meant to be. A caller who wants another colour sets that slot
 * through `classNames`, which works where a `text-*` utility never could.
 *
 * What is *not* inline is the row's own background, because it has a hover
 * state and inline styles have no `:hover`. It reads a `--n-row` slot instead,
 * which classes then set — a custom property is invisible to a host stylesheet,
 * so a one-class variant wins there without a fight.
 */
const rowClasses =
  '[--n-row:transparent] ' +
  // The ring's colour as well, for a row that takes the focus.
  '[transition:background-color_var(--neba-duration)_var(--neba-ease),outline-color_var(--neba-duration)_var(--neba-ease)]';

/**
 * What a row that answers a press needs beyond the pointer treatment.
 *
 * `tabIndex` is the whole point: a row whose only way in is `onClick` is a
 * control that a keyboard cannot reach at all, and `cursor-pointer` advertises
 * it as one anyway. The ring is inset rather than offset, because the sheet
 * clips at its own rounded edge and an outline drawn outside the first or last
 * row is an outline with its top or bottom sliced off.
 *
 * The `role` is deliberately left alone. `role="button"` on a `<tr>` reads well
 * in isolation and takes the row semantics off it — which orphans every `<td>`
 * inside from the table they belong to, and costs a screen reader the column
 * headers, the row position and the count.
 */
const clickableRowClasses =
  `cursor-pointer ${ringRestClasses} ` +
  'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:[outline-offset:-2px]';

/**
 * The rule between rows is the same `--n-line` a Card scores its sections with,
 * so a table on a card and the card's own dividers are one family of lines.
 */
const rowRuleStyle: React.CSSProperties = {
  borderTop: '1px solid var(--n-line)',
  backgroundColor: 'var(--n-row)'
};

/**
 * A grid of data.
 *
 * The sheet is a Box — `variant`, `size`, `color`, `density` and `elevation` all
 * pass straight through, so a table is styled on the same axes as everything it
 * might sit next to. What Table adds is the part that is genuinely tabular: the
 * columns, the rows, and the fact that the two cannot drift apart.
 */
export function Table<Row>(rawProps: TableProps<Row>) {
  const {
    headers,
    items,
    getRowKey,
    caption,
    locale,
    empty,
    striped = false,
    hoverable = false,
    stickyHeader = false,
    maxHeight,
    onRowClick,
    size = 'md',
    density = 'default',
    className,
    classNames,
    style,
    ...boxProps
  } = useStyleDefaults(rawProps, ['size', 'density', 'locale']);

  const messages = useMessages(tableMessages, locale);
  const padX = paddingXValues[density][size];
  const padY = cellPaddingYValues[density][size];
  const clickable = Boolean(onRowClick);
  const lit = hoverable || clickable;

  const cellStyle: React.CSSProperties = { padding: `${padY} ${padX}` };

  const headCellStyle: React.CSSProperties = {
    ...cellStyle,
    // The header sits one step up the sheet's opacity ladder rather than taking
    // a tint: it is still the container, and a coloured band behind a row of
    // column names is the fastest way to make data look like chrome.
    backgroundColor: 'var(--n-panel-press)',
    color: 'var(--n-cell-ink, var(--neba-muted-fg))'
  };

  return (
    <Box
      size={size}
      density={density}
      padded={false}
      className={cx('overflow-x-auto', className ?? '')}
      // The sheet already scrolls sideways, which makes it the box a sticky
      // header sticks to, so it is the one whose height is limited.
      style={maxHeight === undefined ? style : { maxHeight: toLength(maxHeight), ...style }}
      {...boxProps}
    >
      <table
        className={cx(
          'w-full text-start',
          controlTextLeadingClasses[size],
          'text-(--neba-fg)',
          classNames?.table
        )}
        style={{ borderCollapse: 'collapse' }}
      >
        {caption ? (
          <caption
            className={cx(metaTextClasses[size], 'text-(--neba-muted-fg)', classNames?.caption)}
            style={{ ...cellStyle, textAlign: 'start' }}
          >
            {caption}
          </caption>
        ) : null}

        {/* Widths belong on a `<col>`, not on the first row's cells: a width set
            on a `<th>` is a width the browser is free to renegotiate against
            every other row, and only the column element states it once. */}
        <colgroup>
          {headers.map((column) => (
            <col
              key={column.key}
              style={
                column.width === undefined
                  ? undefined
                  : { width: typeof column.width === 'number' ? `${column.width}px` : column.width }
              }
            />
          ))}
        </colgroup>

        <thead className={classNames?.head}>
          <tr>
            {headers.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cx(
                  'font-semibold whitespace-nowrap',
                  stickyHeader ? 'sticky top-0 z-10 [backdrop-filter:var(--neba-blur)]' : '',
                  classNames?.headCell
                )}
                style={{ ...headCellStyle, textAlign: column.align ?? 'start' }}
              >
                {column.label ?? column.key}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className={classNames?.body}>
          {items.length === 0 ? (
            <tr className={cx(rowClasses, classNames?.row)} style={rowRuleStyle}>
              <td
                colSpan={headers.length}
                className={classNames?.empty}
                style={{
                  padding: `2rem ${padX}`,
                  textAlign: 'center',
                  color: 'var(--n-cell-ink, var(--neba-muted-fg))'
                }}
              >
                {empty ?? messages.empty}
              </td>
            </tr>
          ) : (
            items.map((row, index) => (
              <tr
                key={getRowKey ? getRowKey(row, index) : index}
                className={cx(
                  rowClasses,
                  // A 4% mix of the ink, the stripe DataTable draws: the panel
                  // hover token is 82% white, so on a white page the stripes it
                  // drew were not there at all.
                  striped && index % 2 === 1
                    ? '[--n-row:color-mix(in_oklab,var(--neba-fg)_4%,transparent)]'
                    : '',
                  lit ? 'hover:[--n-row:var(--n-soft)]' : '',
                  clickable ? clickableRowClasses : '',
                  classNames?.row
                )}
                style={rowRuleStyle}
                tabIndex={clickable ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        // Only the row's own keys. A cell can hold a link or a
                        // button, and those have an Enter of their own — running
                        // both would open the row and follow the link at once.
                        if (event.target !== event.currentTarget) {
                          return;
                        }

                        if (event.key !== 'Enter' && event.key !== ' ') {
                          return;
                        }

                        // Space scrolls the page otherwise, which is the one
                        // thing a reader pressing it on a row did not ask for.
                        event.preventDefault();
                        onRowClick(row, index);
                      }
                    : undefined
                }
              >
                {headers.map((column) => (
                  <td
                    key={column.key}
                    className={classNames?.cell}
                    style={{ ...cellStyle, textAlign: column.align ?? 'start' }}
                  >
                    {column.render
                      ? column.render(row, index)
                      : ((row as Record<string, unknown>)[column.key] as React.ReactNode)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </Box>
  );
}
