'use client';

import * as React from 'react';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { Box } from '../box/Box.js';
import { Button } from '../button/Button.js';
import { Checkbox } from '../checkbox/Checkbox.js';
import { Pagination } from '../pagination/Pagination.js';
import { TextField } from '../text-field/TextField.js';
import { RowsPerPage } from './RowsPerPage.js';
import {
  compareValues,
  dataHeaderHeights,
  dataRowHeights,
  dataTickWidths,
  defaultColumnWidth,
  isEmptyValue,
  keysBetween,
  minColumnWidth,
  nextSort,
  pageBounds,
  sortRows,
  virtualWindow,
  type SortEntry
} from '../../internal/data-table.js';
import { beginPointerDrag, drawnScale } from '../../internal/drag.js';
import { memoise } from '../../internal/cache.js';
import { dateFormatter } from '../../internal/format.js';
import { fillMessage, tableMessages, useMessages } from '../../internal/i18n.js';
import { searchHaystack, searchText } from '../../internal/search.js';
import { ChevronIcon } from '../../internal/icons.js';
import { observeResize } from '../../internal/observe.js';
import { downloadText, toCsv } from '../../internal/csv.js';
import {
  controlTextLeadingClasses,
  cx,
  hasContent,
  insetRingClasses,
  metaTextClasses,
  paddingXValues,
  srOnlyClasses,
  toLength,
  transitionClasses
} from '../../internal/styles.js';
import type { NebaAlign, NebaColor, NebaElevation, NebaSize, NebaStyleProps } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { whenIdle } from '../../internal/idle.js';
import { useIntlLocale } from '../../internal/media.js';

/* ---------------------------------------------------------------------------
 * Vocabulary
 * ------------------------------------------------------------------------- */

/** Which way a column runs when it is sorted. */
export type DataTableSortDirection = 'asc' | 'desc';

/** One key of the sort, and its direction. A sort is a list of these. */
export interface DataTableSort {
  /** The column's `key`. */
  key: string;
  direction: DataTableSortDirection;
}

/**
 * How many rows may be chosen at once.
 *
 * `none` is the default: a table that highlights a row under the pointer but
 * cannot be selected is a table that has promised something it does not do.
 */
export type DataTableSelectionMode = 'none' | 'single' | 'multiple';

/**
 * Which rows carry the tint, counted the way a reader counts them — `odd` is
 * the first, the third and the fifth.
 */
export type DataTableStripe = 'odd' | 'even';

/**
 * How the rows are handed out.
 *
 * - `scroll` — all of them, in one scrolling body. With a `height` set this is
 *   the virtualized mode, and the one to reach for at any size.
 * - `pages` — a slice at a time, with a footer to step through them. Right when
 *   the row's position in the whole set is information (a ledger, a log), and
 *   the only option when the rows are being fetched a page at a time.
 */
export type DataTablePaging = 'scroll' | 'pages';

/** The three things the table does to the rows before drawing them. */
export type DataTableStage = 'sort' | 'filter' | 'pages';

/**
 * A column: its heading, how wide it is, how to get a value out of a row and
 * how to draw one.
 *
 * The split between `value` and `render` is the whole shape of this type. A
 * `render` decides what a reader sees; a `value` decides what the sort and the
 * search see. Most columns need neither — the cell is `row[key]` and that is
 * what is compared and matched. A column that draws a Chip needs `render`, and
 * it needs `value` as well the moment it is sortable, because a React element
 * has no order.
 */
export interface DataTableColumn<Row> {
  /**
   * Identifies the column — to `sort`, to `columnWidths`, and unless `value` or
   * `render` says otherwise, it names the property to read off each row.
   */
  key: string;
  /** The heading. Defaults to the `key`, which is usually not what you want. */
  label?: React.ReactNode;
  /**
   * The heading above this column and its neighbours.
   *
   * Adjacent columns carrying the same string are drawn under one merged cell
   * in a second header row; a column with no `group` spans both rows. Merging
   * by adjacency rather than by a separate model is deliberate — a group is a
   * run of columns, and a table where "Address" covers columns 2, 5 and 9 is a
   * table whose columns are in the wrong order.
   */
  group?: string;
  /**
   * How wide, in pixels. Columns that do not say share whatever is left.
   *
   * Pixels rather than any CSS length, because the width is a number the resize
   * drag does arithmetic on. A column that has been dragged keeps the dragged
   * width until it is double-clicked.
   */
  width?: number;
  /** How narrow a drag may make it. @default 48 */
  minWidth?: number;
  /**
   * Which edge the cells line up against. Numbers want `end` so their digits
   * line up in a column.
   * @default 'start'
   */
  align?: NebaAlign;
  /** The heading's own alignment, when it should differ from the cells'. */
  headerAlign?: NebaAlign;
  /** Whether this column can be sorted. Defaults to the table's `sortable`. */
  sortable?: boolean;
  /** Whether this column can be dragged wider. Defaults to `resizable`. */
  resizable?: boolean;
  /**
   * Whether the search looks in this column.
   * @default true
   */
  searchable?: boolean;
  /** Leaves the column out without removing it from the list. */
  hidden?: boolean;
  /**
   * Freezes the column against one edge while the rest scroll past it.
   *
   * A pinned column needs a `width`: the offsets the sticky cells sit at are
   * the sum of the widths before them, and a column that has not said how wide
   * it is has no number to add. Without one it is measured at the default.
   *
   * Pinning also **moves** the column: everything pinned to the start is drawn
   * first, in the order given, and everything pinned to the end last. A frozen
   * column in the middle of the scrolling ones would be a column that overlaps
   * its neighbours instead of holding still.
   */
  pinned?: 'start' | 'end';
  /**
   * The value behind the cell: what is sorted, what the search is matched
   * against, and what the cell shows when there is no `render`. Defaults to
   * `row[key]`.
   */
  value?: (row: Row) => unknown;
  /**
   * Orders two rows by this column, for a value the default comparison cannot
   * rank — a status that goes `draft`, `review`, `live` rather than
   * alphabetically. Always written ascending; the table reverses it.
   */
  compare?: (a: Row, b: Row) => number;
  /**
   * Draws the cell. `index` is the row's place in the sorted, filtered order,
   * counted from `0` across every page — so `(row, index) => index + 1` is a
   * running row number.
   */
  render?: (row: Row, index: number) => React.ReactNode;
  /**
   * What an export writes for this cell.
   *
   * Defaults to `value`, and then to `row[key]`. It is separate from `render`
   * on purpose: a cell that draws a Chip, an Avatar or a progress bar has no
   * text to put in a file, and `render`'s return is a React element rather than
   * something a spreadsheet can hold.
   */
  exportValue?: (row: Row) => unknown;
  /** Whether an export writes this column; `false` leaves it out. @default true */
  exportable?: boolean;
  /**
   * Lets a cell in this column be edited in place.
   *
   * A function decides per row — a locked record, a computed field, a row
   * somebody else is holding. `onCellEdit` is what receives the new value; a
   * column with no handler above it is not editable however this is set.
   */
  editable?: boolean | ((row: Row) => boolean);
  /**
   * What kind of field the editor is. `number` keeps the keypad on a phone and
   * hands back a number rather than a string.
   * @default 'text'
   */
  editType?: 'text' | 'number';
  /**
   * The one number that stands for a whole group of rows in this column.
   *
   * Called with the rows of one group. There is no `'sum' | 'avg'` shorthand
   * on purpose: the moment a table has one column that needs a weighted mean
   * or a distinct count, half the columns are functions and half are strings.
   */
  aggregate?: (rows: Row[]) => React.ReactNode;
}

export interface DataTableProps<Row>
  extends
    NebaStyleProps,
    Omit<
      React.ComponentPropsWithoutRef<'div'>,
      'color' | 'children' | 'onSelect' | 'defaultValue'
    > {
  /** The columns, in the order they appear. */
  headers: readonly DataTableColumn<Row>[];
  /** The rows. */
  items: readonly Row[];
  /**
   * A stable identity per row, and the value `selected` is a list of.
   *
   * Defaults to the row's index in `items`, which is enough for a table that
   * only ever displays. The moment rows can be chosen, sorted or filtered it is
   * required in practice: an index identifies a position, and every one of
   * those three changes which row is in it.
   */
  getRowKey?: (row: Row, index: number) => React.Key;

  /**
   * Drop shadow depth. `0` (the default) is flat.
   * @default 0
   */
  elevation?: NebaElevation;
  /**
   * How tall the scrolling body is — a number is pixels, a string any CSS
   * length. **This is what turns virtual scrolling on**: rows can only be left
   * out of the DOM if something bounds the height they would have taken.
   */
  height?: number | string;
  /** The same, as a ceiling: the table is as tall as its rows, up to this. */
  maxHeight?: number | string;
  /**
   * How tall one row is, in pixels. Defaults to the `size`/`density` ladder.
   *
   * Every row is this tall and cells never wrap — which is what makes the
   * scroll position arithmetic rather than a measurement. Raise it for a table
   * whose cells hold an Avatar or two lines of text.
   */
  rowHeight?: number;
  /**
   * Tints every other row. `true` means `even` — the second, the fourth, the
   * sixth — and the parity is counted over the whole set, so it does not change
   * when the rows are scrolled or sorted.
   * @default false
   */
  striped?: boolean | DataTableStripe;
  /**
   * Lights the row under the pointer.
   * @default true
   */
  hoverable?: boolean;
  /**
   * Pins the header while the body scrolls.
   * @default true
   */
  stickyHeader?: boolean;
  /** Shown above the table, and read out as its accessible name. */
  caption?: React.ReactNode;
  /** The name the grid is announced by, when there is no `caption`. */
  label?: string;
  /** What to show instead of rows when there are none. */
  empty?: React.ReactNode;

  /**
   * Leaves the rows that are off screen out of the DOM. Needs a `height` or a
   * `maxHeight` to have anything to measure against; without one every row is
   * rendered whatever this says, and so is every row of a grouped table. A
   * development build says so in the console when either draws more than 500
   * rows; `false` says that every row is meant to be drawn.
   * @default true
   */
  virtual?: boolean;
  /**
   * How many rows are kept rendered past each edge of the viewport, so a fast
   * scroll does not show a band of nothing.
   * @default 8
   */
  overscan?: number;

  /**
   * Makes every column sortable. A column overrides it either way with its own
   * `sortable`.
   * @default false
   */
  sortable?: boolean;
  /**
   * Whether more than one column can be sorted at a time. With `multiple`, a
   * Shift-click adds a column to the sort instead of replacing it.
   * @default 'single'
   */
  sortMode?: 'single' | 'multiple';
  /** The sort. Use with `onSortChange` for a controlled one. */
  sort?: readonly DataTableSort[];
  /** What it starts as, for an uncontrolled one. */
  defaultSort?: readonly DataTableSort[];
  onSortChange?: (sort: DataTableSort[]) => void;

  /**
   * Lets the headers be dragged wider or narrower. A double-click on the handle
   * gives the column its original width back.
   * @default false
   */
  resizable?: boolean;
  /** The widths, keyed by column. Use with `onColumnWidthsChange`. */
  columnWidths?: Readonly<Record<string, number>>;
  /**
   * The order the columns are drawn in, as a list of keys.
   *
   * A key the list does not mention keeps its place behind the ones it does —
   * so an order that names two columns moves those two and leaves the rest
   * alone, and a column added to `columns` later appears without the stored
   * order having to be migrated.
   */
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  onColumnOrderChange?: (order: string[]) => void;
  /**
   * Lets a header be dragged along the row to move its column.
   *
   * Off by default. It is a real gesture on a real control, and a table whose
   * columns move when a reader meant to press a heading is worse than one whose
   * columns do not move at all.
   * @default false
   */
  reorderable?: boolean;
  /** What they start as, for an uncontrolled table. */
  defaultColumnWidths?: Readonly<Record<string, number>>;
  onColumnWidthsChange?: (widths: Record<string, number>) => void;

  /**
   * How many rows may be chosen.
   * @default 'none'
   */
  selectionMode?: DataTableSelectionMode;
  /** The chosen rows, as their keys. Use with `onSelectedChange`. */
  selected?: readonly React.Key[];
  /** Which start chosen, for an uncontrolled table. */
  defaultSelected?: readonly React.Key[];
  /**
   * The keys, and the rows behind them — including rows on other pages. A table
   * whose caller does the paging keeps a key chosen on another page, and hands
   * over no row for it, because it was never given one.
   */
  onSelectedChange?: (selected: React.Key[], rows: Row[]) => void;
  /**
   * Adds a column of ticks, and one in the header that chooses every displayed
   * row at once. The rows stay clickable either way; this is for a table where
   * choosing is the task rather than something done on the way past.
   * @default false
   */
  checkboxes?: boolean;
  /**
   * Fires on every press of a row, after the press has changed the selection. A
   * press on the row's own tick or inside an open cell editor is not a press on
   * the row.
   */
  onRowClick?: (row: Row, index: number, event: React.MouseEvent<HTMLTableRowElement>) => void;
  /** Fires on a double-click, and on Enter. Opening the row is what this is. */
  onRowActivate?: (row: Row, index: number) => void;

  /**
   * Whether the rows arrive all at once or a page at a time.
   * @default 'scroll'
   */
  paging?: DataTablePaging;
  /** The current page, 1-based. Use with `onPageChange`. */
  page?: number;
  /** @default 1 */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /**
   * The address of a page, which turns the footer's page numbers into real
   * links — the same prop on Pagination, handed through.
   *
   * Without it the pages are buttons, and a crawler cannot press one, so the
   * rows past the first page are out of its reach. A press on a link still
   * moves the table without leaving the page; a press with a modifier key is
   * left to the browser, which opens the address.
   */
  getPageHref?: (page: number) => string;
  /** How many rows a page holds. Use with `onPageSizeChange`. */
  pageSize?: number;
  /** @default 25 */
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /**
   * What the footer's page-size Select offers. An empty list drops the control.
   * @default [10, 25, 50, 100]
   */
  pageSizeOptions?: readonly number[];
  /**
   * The bar under the table: how many rows there are, how many are chosen, and
   * the pages. On by default whenever `paging` is `pages`.
   */
  footer?: boolean;

  /**
   * The query every searchable column is matched against. Use with
   * `onSearchChange` for a controlled field.
   */
  search?: string;
  /** What it starts as, for an uncontrolled one. */
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  /** Draws the search field above the table. @default false */
  searchable?: boolean;
  /** Overrides the field's placeholder and its accessible name. */
  searchPlaceholder?: string;
  /**
   * A filter of your own, applied after the search. Return `false` to drop a
   * row.
   */
  filter?: (row: Row, index: number) => boolean;
  /** Content at the end of the bar the search field sits in. */
  toolbar?: React.ReactNode;
  /**
   * Adds a button that writes the rows out as a CSV file.
   *
   * **Every row the reader is currently looking at, not the page they are on.**
   * The search and the sort are applied and the paging is not, because a file
   * of page 3 is not a file anybody asked for. A `manual` table exports the
   * rows it was handed, which is the same rule seen from the server's side.
   * @default false
   */
  exportable?: boolean;
  /** What the downloaded file is called. @default 'table.csv' */
  exportFileName?: string;
  /**
   * Takes the CSV instead of downloading it — to post it somewhere, to open it
   * in a viewer of your own, or to add a sheet around it.
   */
  onExport?: (csv: string) => void;
  /**
   * Puts a `'` in front of an exported text cell that starts with `=`, `+`, `-`,
   * `@`, a tab or a carriage return, so a spreadsheet shows it rather than
   * running it as a formula. Turn it off only for a file no spreadsheet opens.
   * @default true
   */
  exportEscapeFormulas?: boolean;
  /**
   * Called when an edited cell is committed. Without it, nothing is editable.
   *
   * The table holds no copy of the rows: it hands the new value over and draws
   * whatever comes back in `items`. A table that wrote into its own copy would
   * be a table showing something the application does not know about.
   */
  onCellEdit?: (row: Row, column: DataTableColumn<Row>, value: string | number) => void;
  /**
   * Groups the rows under a heading row, by whatever this returns.
   *
   * The grouping runs after the search and the sort, so a sorted table stays
   * sorted inside each group and a filtered one groups only what is left.
   * `undefined` from a row puts it in no group at all, above the rest.
   */
  groupBy?: (row: Row) => string | undefined;
  /** Whether a group can be folded away. @default true */
  collapsibleGroups?: boolean;
  /** Which groups start folded, by the label `groupBy` returned. */
  defaultCollapsedGroups?: readonly string[];

  /**
   * Which stages the caller has already done — for a table whose rows come from
   * a server a page at a time. `true` is all three.
   *
   * With `pages` in the list, `items` is taken to be one page and `rowCount`
   * says how many rows there are in total.
   * @default false
   */
  manual?: boolean | readonly DataTableStage[];
  /** How many rows there are in total, when the table is not doing the paging. */
  rowCount?: number;

  /**
   * The language the table's own words are in — the search field's placeholder,
   * the ticks' labels, the footer's count.
   *
   * It is also what the default sort compares strings with, what a date in a
   * column without `render` is written in, and what the footer's counts are
   * written in. Pass it whenever the markup is rendered on a server: without it
   * all three follow the runtime's own locale, and a server that disagrees with
   * the browser about that produces two different row orders for the same
   * table.
   */
  locale?: string;
}

/* ---------------------------------------------------------------------------
 * Drawing
 * ------------------------------------------------------------------------- */

/**
 * The row's background is a slot rather than a class, for the reason Table's
 * is: it has a hover state, and an inline style has no `:hover`. Everything
 * inside a cell is inline — see the note on `paddingXValues` — and a slot is
 * the one way a class can still reach in there.
 */
const rowClasses =
  '[--n-row:transparent] ' + '[transition:background-color_var(--neba-duration)_var(--neba-ease)]';

/**
 * The zebra, and the one place this component leaves the panel ladder.
 *
 * The ladder is white over whatever is behind it — `--neba-panel` is 66% white
 * and `--neba-panel-hover` is 82% — so a stripe taken from it is a *lighter*
 * sheet, which reads beautifully over the gradient a docs page paints and not
 * at all over the white one a product ships. Zebra striping exists so the eye
 * can track across a wide row; a stripe that is invisible on a white page has
 * not done that.
 *
 * So it is mixed from `--neba-fg` instead: near-black on a light theme and
 * near-white on a dark one, four percent of either, which lands the same amount
 * of separation on both and on any backdrop. It is declared on the sheet rather
 * than on `:root` because a `var()` resolves where it is written, and a token
 * derived once at the top of the document would freeze to the light theme's
 * foreground inside a `.dark` subtree.
 */
const stripeSlot = { '--n-stripe': 'color-mix(in oklab, var(--neba-fg) 4%, transparent)' };

/**
 * The heading, as a control.
 *
 * A real `<button>`, so it is reachable by tab and announced as pressable. The
 * `<th>` around it carries `aria-sort`, which is what says *how* it is sorted;
 * the button only says that pressing changes it.
 */
const sortButtonClasses =
  'group/sort flex w-full min-w-0 cursor-pointer items-center gap-1 text-inherit ' +
  // The house transition, ring at rest included, so the focus ring fades in
  // rather than snapping.
  `${transitionClasses} ` +
  'hover:text-(--n-accent) ' +
  'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-1 ' +
  '[&_svg]:pointer-events-none [&_svg]:size-[1.15em] [&_svg]:shrink-0';

/**
 * The grab area, wider than the line it draws.
 *
 * Eight pixels of target for a one-pixel affordance: a resize handle you have
 * to hit exactly is the reason people give up on resizing columns. It sits half
 * outside its own cell so the target straddles the boundary the way the cursor
 * says it does.
 *
 * It is also a focusable `separator` the arrow keys move, as a Sidebar's edge
 * is: a column cut short is text a reader can only get back by widening it, and
 * a boundary only a pointer can move keeps that text from the keyboard.
 */
const resizeHandleClasses =
  'absolute inset-y-0 z-10 w-2 cursor-col-resize select-none ' +
  'end-0 translate-x-1/2 rtl:-translate-x-1/2 ' +
  'after:absolute after:inset-y-1 after:start-1/2 after:w-px ' +
  'after:[background:transparent] ' +
  'after:[transition:background_var(--neba-duration)_var(--neba-ease)] ' +
  // Held as well as hovered: pointer capture means the pointer may be well away
  // from the handle while the drag is running, and a rule that went out under
  // the hand reads as the drag having been let go. Focused too, so the line the
  // arrow keys move is drawn while they move it.
  'hover:after:[background:var(--n-accent)] data-[dragging]:after:[background:var(--n-accent)] ' +
  'focus-visible:after:[background:var(--n-accent)] ' +
  // Lit on the frame of the press and drained on the release, which a drag's
  // own mark says more reliably than `:active` does.
  'active:after:[transition-duration:0ms] data-[dragging]:after:[transition-duration:0ms] ' +
  // Inside the edge: the handle is as tall as the header cell, and the header
  // is at the top of the box that scrolls.
  '[outline:0_solid_transparent] focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-[-2px]';

/** How far one arrow key press moves a column's boundary. The Sidebar's step. */
const KEYBOARD_STEP = 16;

/** Replaced by the consumer's bundler, as it is in React and Base UI. */
declare const process: { env: { NODE_ENV?: string } };

/**
 * How many rows a table may draw in full before a development build says that
 * virtual scrolling is not on. Below it, every row in the DOM costs less than a
 * reader would notice; well above it, the first render and every re-render
 * are the time a table of that size takes.
 */
const UNWINDOWED_ROWS = 500;

/** What moves a column along the row from its heading. */
const MOVE_SHORTCUTS = 'Alt+ArrowLeft Alt+ArrowRight';

/**
 * How many rows the search folds between two looks at the clock, and how long
 * one idle slice may run. A row of six columns folds in about a microsecond,
 * so a slice is a few hundred rows at most and a key pressed while one runs
 * waits less than a frame for it.
 */
const FOLD_ROWS = 200;
const FOLD_BUDGET = 8;

/**
 * Puts a plain cell's whole text in its `title` when the cell cuts it short.
 *
 * Measured as the pointer arrives rather than on render, because whether a
 * cell overflows depends on a width nothing in the render knows, and written
 * straight to the element so that hovering a row re-renders nothing. A screen
 * reader already reads the whole text; this is for the eye.
 */
function titleCutCell(event: React.PointerEvent<HTMLTableCellElement>) {
  const cell = event.currentTarget;

  if (cell.scrollWidth > cell.clientWidth) {
    cell.title = cell.textContent ?? '';
  } else {
    cell.removeAttribute('title');
  }
}

/** What a press inside a cell belongs to, rather than to the row around it. */
const PRESSABLE_IN_CELL =
  'button, a, input, select, textarea, label, [role="button"], [role="checkbox"], [role="switch"], [role="radio"]';

/**
 * The rule a carried column will land against, on a heading's start or end
 * edge. A box shadow has no logical form, so the right-to-left half is said
 * out loud.
 */
const dropMarkerClasses = {
  start: 'shadow-[inset_2px_0_0_var(--n-accent)] rtl:shadow-[inset_-2px_0_0_var(--n-accent)]',
  end: 'shadow-[inset_-2px_0_0_var(--n-accent)] rtl:shadow-[inset_2px_0_0_var(--n-accent)]'
} as const;

/**
 * What the table draws in a row that answers a press for itself: the row's
 * tick, and a cell's open editor. A click or a double-click there is theirs,
 * and not a press on the row that `onRowClick` or `onRowActivate` hears. The
 * tick and not its cell: the rest of the cell is the row, as its pointer
 * press already is.
 */
const OWN_CONTROLS = '[data-neba-tick] [role="checkbox"], [data-neba-editor]';

/**
 * What a cell with no `render` writes.
 *
 * A `Date` is written as a date in the table's language. Handed to React as it
 * came, it was an object where a child was expected, and the whole table failed
 * to render, although the sort and the CSV export both knew what a date was.
 * A boolean is written as `true` or `false`, which is what the search matches
 * and the CSV holds; React draws nothing for one, so the cell was empty while
 * the rest of the table could see the value. Anything else is written as it
 * came, as before.
 */
function plainCell(value: unknown, locale: string | undefined): React.ReactNode {
  if (typeof value === 'boolean') {
    return String(value);
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? ''
      : dateFormatter(locale, { dateStyle: 'medium' }).format(value);
  }

  return value as React.ReactNode;
}

/** What a locale comes to for each of the three `Intl` objects the table builds. */
interface ResolvedLocales {
  collator: string;
  number: string;
  date: string;
}

const resolvedLocales = new Map<string, ResolvedLocales>();

/**
 * The locale each of the table's `Intl` objects settles on, for what was asked.
 *
 * A server-rendered table with no `locale` is drawn in `en-US` until hydration
 * is over and in the runtime's own language after it, so the locale it is
 * handed goes from `'en-US'` to `undefined` one render after the page
 * hydrates. Keyed on that, the collator was built again, every row was sorted
 * again and every row on screen was drawn again — on a reader whose runtime
 * already spoke `en-US`, and so for nothing. Keyed on what the locale resolves
 * to instead, the two are the same string and nothing is rebuilt; a runtime
 * in another language still gets its own order and its own dates.
 *
 * One answer per object rather than one for all three, because they do not
 * agree: a collator resolves `en-GB` to `en`, whose order is the same, while a
 * date written in `en-GB` is not one written in `en`. The answer includes the
 * extensions each object reads, so building from it is building from the
 * locale it came from.
 */
function resolveLocales(locale: string | undefined): ResolvedLocales {
  return memoise(resolvedLocales, locale ?? '', () => ({
    collator: new Intl.Collator(locale).resolvedOptions().locale,
    number: new Intl.NumberFormat(locale).resolvedOptions().locale,
    date: new Intl.DateTimeFormat(locale).resolvedOptions().locale
  }));
}

/** The `<tr>` drawn for a key, or `null` when the window has not drawn it. */
function rowElement(body: HTMLTableSectionElement, key: string): HTMLTableRowElement | null {
  for (let index = 0; index < body.rows.length; index += 1) {
    if (body.rows[index].dataset.nebaRow === key) {
      return body.rows[index];
    }
  }

  return null;
}

/** The magnifier on the search field. Local: nothing else in the library draws one. */
function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7.25" cy="7.25" r="4.75" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="m10.75 10.75 2.75 2.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** One row of `items`, with everything the table needs to talk about it. */
interface RowEntry<Row> {
  row: Row;
  /** The caller's key, handed back verbatim by `onSelectedChange`. */
  identity: React.Key;
  /** The same key as a string, which is what the sets and the ranges use. */
  key: string;
  /** Where it sat in `items`, which is what `getRowKey` was told. */
  origin: number;
}

/** Where each pinned column comes to rest, by key, against its own edge. */
interface PinOffsets {
  start: ReadonlyMap<string, number>;
  end: ReadonlyMap<string, number>;
}

/** The sheet's own ground, as a layer a row's tint can be laid over. */
const pinnedPanel = 'linear-gradient(var(--n-panel-press), var(--n-panel-press))';

/**
 * A pinned cell's own styles.
 *
 * The background is layers over the page's own colour because neither the
 * row's tint nor the sheet's ground covers anything on its own: the tint is
 * often transparent, and `--n-panel-press` is mixed into `--neba-backing`,
 * which is transparent too outside reduced transparency, so in the dark theme
 * it is white at 9% and the cells scrolling under a pinned column showed
 * through. The tint over the sheet's ground over `--neba-surface` keeps
 * stripes, hover and selection and is opaque.
 */
function pinnedStyle(edge: 'start' | 'end', offset: number, header: boolean): React.CSSProperties {
  return {
    position: 'sticky',
    insetInlineStart: edge === 'start' ? `${offset}px` : undefined,
    insetInlineEnd: edge === 'end' ? `${offset}px` : undefined,
    // A body cell above the scrolling cells and under a sticky header. A header
    // cell above the sticky headings beside it too, which are `z-20`: at a lower
    // number the headings scrolling past slid over the frozen one.
    zIndex: header ? 21 : 1,
    backgroundColor: 'var(--neba-surface)',
    backgroundImage: header
      ? pinnedPanel
      : `linear-gradient(var(--n-row), var(--n-row)), ${pinnedPanel}`
  };
}

/** A column's pinned styles, or none for a column that scrolls. */
function columnPinStyle<Row>(
  column: DataTableColumn<Row>,
  offsets: PinOffsets,
  header: boolean
): React.CSSProperties {
  if (!column.pinned) {
    return {};
  }

  const offset =
    column.pinned === 'start' ? offsets.start.get(column.key) : offsets.end.get(column.key);

  return pinnedStyle(column.pinned, offset ?? 0, header);
}

/** The value behind a cell: the column's `value`, or the property its key names. */
function cellValue<Row>(column: DataTableColumn<Row>, row: Row): unknown {
  return column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];
}

/**
 * Whether one cell edits: there is an `onCellEdit` to hand the value to, and
 * the column says so for this row.
 */
function cellEditable<Row>(column: DataTableColumn<Row>, row: Row, handled: boolean): boolean {
  return (
    handled &&
    (typeof column.editable === 'function' ? column.editable(row) : Boolean(column.editable))
  );
}

/*
 * The tick is centred by a flex box around it rather than by `align-middle`
 * on the Checkbox itself: Checkbox's own root already carries `align-top`,
 * and two Tailwind utilities of equal specificity resolve by their order in
 * the generated stylesheet rather than by which one was written last.
 */
function tickBox(control: React.ReactNode) {
  return <span className="flex items-center justify-center">{control}</span>;
}

/* ---------------------------------------------------------------------------
 * One body row
 * ------------------------------------------------------------------------- */

/** What every row is drawn with, whichever row it is. */
interface RowLook<Row> {
  columns: readonly DataTableColumn<Row>[];
  reactId: string;
  selects: boolean;
  navigable: boolean;
  showTicks: boolean;
  /** Whether a press on a row does anything, which is what its cursor says. */
  pressable: boolean;
  virtualized: boolean;
  headRows: number;
  /** Which parity carries the stripe, or `null` for a table with none. */
  stripe: 0 | 1 | null;
  hoverable: boolean;
  rowHeight: number;
  cellStyle: React.CSSProperties;
  pinOffsets: PinOffsets;
  /** Whether anything is pinned to the start, which freezes the tick column too. */
  pinsStart: boolean;
  filler: boolean;
  /** Whether there is an `onCellEdit` for an editable column to answer to. */
  edits: boolean;
  size: NebaSize;
  color: NebaColor;
  /** What a date in a plain cell is written in, as `resolveLocales` settled it. */
  dateLocale: string;
  /** The id of the first half of every tick's name. */
  tickNameId: string;
  /** What a tick is called when there is no first cell to name it after. */
  selectRowLabel: string;
}

/**
 * What a row does when it is pressed. Read when the press happens rather than
 * when the row was drawn, so a row that was not drawn again still acts on the
 * table as it is now.
 */
interface RowActions<Row> {
  pointerDown: (entry: RowEntry<Row>, event: React.PointerEvent<HTMLTableRowElement>) => void;
  click: (
    entry: RowEntry<Row>,
    position: number,
    event: React.MouseEvent<HTMLTableRowElement>
  ) => void;
  doubleClick: (
    entry: RowEntry<Row>,
    position: number,
    event: React.MouseEvent<HTMLTableRowElement>
  ) => void;
  tick: (key: string) => void;
  openEditor: (rowKey: string, columnKey: string) => void;
  editorBlur: (entry: RowEntry<Row>, column: DataTableColumn<Row>, raw: string) => void;
  editorKeyDown: (
    entry: RowEntry<Row>,
    column: DataTableColumn<Row>,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => void;
}

interface DataTableRowProps<Row> {
  entry: RowEntry<Row>;
  /** Its place among the displayed rows, which the stripe and `aria-rowindex` count. */
  index: number;
  /** Its place in the sorted, filtered order across every page — what `render` is told. */
  position: number;
  selected: boolean;
  active: boolean;
  /** The key of the column whose editor is open in this row, if one is. */
  editing: string | null;
  look: RowLook<Row>;
  actions: { readonly current: RowActions<Row> | null };
  /**
   * The props the caller last rendered the table with, which are never read.
   *
   * A cell's `render`, `value` and `editable` are the caller's functions and
   * may read anything the caller holds, a row changed in place included, so
   * every row is drawn again whenever the caller draws the table. What a row
   * is spared is the table's own renders: a scroll across a row boundary, the
   * active row moving, a selection or a column width the table keeps itself.
   */
  redraw: object;
}

/**
 * One body row, drawn again only when something it draws has changed.
 *
 * The table renders for things one or two rows care about — the active row
 * moving, a scroll crossing a row boundary, a pointer dragging a run — and
 * every row in the window was drawn again with it, cell by cell and closure
 * by closure. As a component of its own, with what it draws passed in and
 * what it does read through `actions` when it happens, a row whose props did
 * not change is skipped.
 */
function DataTableRow<Row>({
  entry,
  index,
  position,
  selected,
  active,
  editing,
  look,
  actions
}: DataTableRowProps<Row>) {
  const { columns, reactId, cellStyle } = look;
  const firstCellId = `${reactId}-first-${entry.origin}`;

  return (
    <tr
      id={`${reactId}-${entry.key}`}
      aria-selected={look.selects ? selected : undefined}
      aria-rowindex={look.virtualized ? index + look.headRows + 1 : undefined}
      data-neba-row={entry.key}
      className={cx(
        rowClasses,
        // An if/else, not stacked variants: two Tailwind classes
        // of equal specificity resolve by their order in the
        // generated stylesheet, not by the order written here.
        selected
          ? '[--n-row:var(--n-soft-press)]'
          : look.stripe !== null && index % 2 === look.stripe
            ? '[--n-row:var(--n-stripe)]'
            : '',
        !selected && look.hoverable ? 'hover:[--n-row:var(--n-soft)]' : '',
        active && look.navigable ? '[box-shadow:inset_0_0_0_1px_var(--n-ring)]' : '',
        look.pressable ? 'cursor-default' : ''
      )}
      style={{ height: `${look.rowHeight}px`, backgroundColor: 'var(--n-row)' }}
      onPointerDown={(event) => actions.current?.pointerDown(entry, event)}
      onClick={(event) => actions.current?.click(entry, position, event)}
      onDoubleClick={(event) => actions.current?.doubleClick(entry, position, event)}
    >
      {/*
        A row's tick is out of the tab order and named after its row. Every
        tick a tab stop was a table of a hundred rows a keyboard had to cross a
        hundred times, for a choice Space already makes on the active row; and
        every one named "Select row" was a hundred controls a screen reader
        could not tell apart. The name is the words and then the row's first
        cell, by reference, so a cell drawn by `render` names the row as well
        as a plain one does. The ids are built from where the row sat in
        `items` rather than from its key, which may hold a space, and a space
        splits a list of ids.
      */}
      {look.showTicks ? (
        <td
          data-neba-tick=""
          role={look.selects ? 'gridcell' : undefined}
          style={{
            ...cellStyle,
            padding: 0,
            overflow: 'visible',
            ...(look.pinsStart ? pinnedStyle('start', 0, false) : {})
          }}
        >
          {tickBox(
            <Checkbox
              size={look.size}
              color={look.color}
              checked={selected}
              tabIndex={-1}
              aria-labelledby={columns.length > 0 ? `${look.tickNameId} ${firstCellId}` : undefined}
              aria-label={columns.length > 0 ? undefined : look.selectRowLabel}
              onCheckedChange={() => actions.current?.tick(entry.key)}
            />
          )}
        </td>
      ) : null}

      {columns.map((column, columnIndex) => {
        const editable = cellEditable(column, entry.row, look.edits);
        const open = editing === column.key;
        const initial = open ? cellValue(column, entry.row) : undefined;

        return (
          <td
            key={column.key}
            id={look.showTicks && columnIndex === 0 ? firstCellId : undefined}
            role={look.navigable ? 'gridcell' : undefined}
            style={{
              ...cellStyle,
              ...columnPinStyle(column, look.pinOffsets, false),
              textAlign: column.align ?? 'start',
              cursor: editable && !open ? 'cell' : undefined
            }}
            onPointerEnter={column.render || open ? undefined : titleCutCell}
            onDoubleClick={
              editable
                ? (event) => {
                    // A cell that opens an editor has answered
                    // the double-click; `onRowActivate` must not
                    // also fire and take the reader elsewhere.
                    event.stopPropagation();
                    actions.current?.openEditor(entry.key, column.key);
                  }
                : undefined
            }
          >
            {open ? (
              /*
               * A bare `<input>` rather than a TextField: a field inside a
               * table cell has to be exactly the height of the row it is in,
               * and TextField's shell — the label column, the two message
               * lines, its own padding — is a form's shape rather than a
               * cell's.
               */
              <input
                autoFocus
                data-neba-editor=""
                type={column.editType === 'number' ? 'number' : 'text'}
                defaultValue={initial === null || initial === undefined ? '' : String(initial)}
                aria-label={typeof column.label === 'string' ? column.label : column.key}
                className="neba-input w-full bg-transparent [font:inherit] text-inherit [outline:none]"
                style={{ textAlign: column.align ?? 'start' }}
                onPointerDown={(event) => event.stopPropagation()}
                onBlur={(event) =>
                  actions.current?.editorBlur(entry, column, event.currentTarget.value)
                }
                onKeyDown={(event) => actions.current?.editorKeyDown(entry, column, event)}
              />
            ) : column.render ? (
              column.render(entry.row, position)
            ) : (
              // What the column says the cell holds, as the sort and the search
              // read it, so a `value` alone is enough to show a derived figure.
              plainCell(cellValue(column, entry.row), look.dateLocale)
            )}
          </td>
        );
      })}

      {look.filler ? <td aria-hidden="true" style={{ ...cellStyle, padding: 0 }} /> : null}
    </tr>
  );
}

const MemoDataTableRow = React.memo(DataTableRow) as typeof DataTableRow;

/* ---------------------------------------------------------------------------
 * The body
 * ------------------------------------------------------------------------- */

interface DataTableBodyProps<Row> {
  /** Every displayed row, drawn or not. */
  paged: readonly RowEntry<Row>[];
  /** Where each displayed row sits in `paged`, by key. */
  pageIndex: ReadonlyMap<string, number>;
  /**
   * What the body holds instead of the flat rows — a grouped body, or the row
   * that says there are none — or `null` for the flat rows, which are the only
   * ones a window is cut from.
   */
  instead: React.ReactNode | null;
  virtualized: boolean;
  rowHeight: number;
  overscan: number;
  /** How tall the box that scrolls is, as the table last measured it. */
  viewportHeight: number;
  /**
   * Where the table hands each scroll of its box. The body puts its own
   * receiver here, since the scroll position is the body's state.
   */
  scrollSinkRef: { current: ((top: number) => void) | null };
  /** The table, whose `aria-activedescendant` the body keeps. */
  tableRef: React.RefObject<HTMLTableElement | null>;
  columnCount: number;
  /** The row whose cell editor is open, which is drawn wherever it has scrolled to. */
  editingKey: string | null;
  /** The active row, in a table the keyboard can act on, or `null`. */
  activeKey: string | null;
  reactId: string;
  /** Draws one row, with everything the table knows as of its last render. */
  row: (entry: RowEntry<Row>, index: number) => React.ReactNode;
}

/**
 * The rows, cut to the window a virtual table draws, and the scroll position
 * that decides the window.
 *
 * A component of its own so that the scroll position is its state rather than
 * the table's. Kept on the table, every scroll across a row boundary drew the
 * whole table again — the search field, every heading, the footer and its
 * page-size control — nearly every frame of a fast scroll, for a change only
 * the rows had. Here a scroll draws the body and nothing else, and the rows
 * that stayed in the window are skipped as before.
 *
 * The table still listens for the scroll, on the box it renders, and hands
 * the offset over through `scrollSinkRef`. The body cannot listen for itself: a
 * layout effect runs before the refs of the elements around it are attached,
 * so on mount the box is not there yet for it to find.
 *
 * It also keeps the table's `aria-activedescendant`, which names the active
 * row only while that row is drawn: the window is what decides that, and the
 * table no longer hears about the window. The attribute is written on the
 * element rather than rendered for the same reason. A grouped table is never
 * virtual, and one with no rows draws none, so both hand their own body in as
 * `instead` and the window is everything.
 */
function DataTableBody<Row>({
  paged,
  pageIndex,
  instead,
  virtualized,
  rowHeight,
  overscan,
  viewportHeight,
  scrollSinkRef,
  tableRef,
  columnCount,
  editingKey,
  activeKey,
  reactId,
  row
}: DataTableBodyProps<Row>) {
  const [scrollTop, setScrollTop] = React.useState(0);

  /*
   * The offset is quantized to whole rows before it becomes state. The window
   * only changes when the offset crosses a row boundary, so storing the raw
   * pixel would re-render sixty times a second to produce the same thirty rows;
   * setting the same value back is a bail-out React already knows how to make.
   */
  useLayoutEffectOnClient(() => {
    const follow = (top: number) => {
      const next = Math.floor(top / rowHeight) * rowHeight;

      setScrollTop((previous) => (previous === next ? previous : next));
    };

    scrollSinkRef.current = follow;

    return () => {
      if (scrollSinkRef.current === follow) {
        scrollSinkRef.current = null;
      }
    };
  }, [rowHeight, scrollSinkRef]);

  const window_ = virtualized
    ? virtualWindow(scrollTop, viewportHeight, rowHeight, paged.length, overscan)
    : { start: 0, end: paged.length, before: 0, after: 0 };

  // Only while the row it names is actually drawn. A wheel can carry the
  // active row out of the virtual window, and pointing the attribute at an id
  // that is no longer in the document is worse than pointing it nowhere.
  const at = activeKey === null ? -1 : (pageIndex.get(activeKey) ?? -1);
  const named =
    at !== -1 && (instead !== null || (at >= window_.start && at < window_.end))
      ? `${reactId}-${activeKey}`
      : null;

  // After every render rather than when `named` changes: on the first one the
  // table's own ref is not attached yet, and nothing is named on it then.
  useLayoutEffectOnClient(() => {
    const table = tableRef.current;

    if (!table || table.getAttribute('aria-activedescendant') === named) {
      return;
    }

    if (named === null) {
      table.removeAttribute('aria-activedescendant');
    } else {
      table.setAttribute('aria-activedescendant', named);
    }
  });

  if (instead !== null) {
    return instead;
  }

  const spacer = (key: string, size: number) =>
    size > 0 ? (
      <tr key={key} aria-hidden="true" style={{ height: `${size}px` }}>
        <td colSpan={columnCount} style={{ padding: 0, border: 0 }} />
      </tr>
    ) : null;

  /*
   * The rows, the spacers with them, and the row being edited wherever it has
   * scrolled to.
   *
   * That row stays in the document when it leaves the window. Unmounted, its
   * editor went with what had been typed in it — the browser sends no `blur`
   * for an element that is taken out, so nothing was committed — and the
   * editor opened again, empty of the edit, when the row came back. It is
   * drawn in its own place inside the spacer, split around it, so every row
   * still sits where it would. One array, so that when the window reaches it
   * again it moves into the run rather than being mounted a second time.
   */
  const held = editingKey === null ? -1 : (pageIndex.get(editingKey) ?? -1);
  const above = held !== -1 && held < window_.start;
  const below = held !== -1 && held >= window_.end;

  return [
    ...(above
      ? [
          spacer('before', held * rowHeight),
          row(paged[held], held),
          spacer('before-rest', window_.before - (held + 1) * rowHeight)
        ]
      : [spacer('before', window_.before)]),
    ...paged
      .slice(window_.start, window_.end)
      .map((entry, offset) => row(entry, window_.start + offset)),
    ...(below
      ? [
          spacer('after-rest', (held - window_.end) * rowHeight),
          row(paged[held], held),
          spacer('after', window_.after - (held - window_.end + 1) * rowHeight)
        ]
      : [spacer('after', window_.after)])
  ];
}

/* ---------------------------------------------------------------------------
 * The component
 * ------------------------------------------------------------------------- */

/**
 * A table for a lot of rows.
 *
 * [Table](../display/table) draws a grid; this one is a place to work. The
 * difference shows up in three decisions and everything else follows from them.
 *
 * **The rows are all the same height, and it is a number.** That is what lets
 * the body render thirty rows out of two hundred thousand and still put the
 * scrollbar in the right place — the offset of a row is its index times a
 * constant, so nothing has to be measured on a scroll frame. It is also why
 * cells truncate instead of wrapping: a cell that decides its own height would
 * make every arithmetic answer above a guess.
 *
 * **Selecting is the file manager's, not the form's.** A click chooses a row
 * and drops the rest, Ctrl adds one, Shift takes the run between, a drag takes
 * the run under the pointer, and the arrow keys do all three with the same
 * modifiers. Ticks are available and are not the default: a column of
 * checkboxes says the task is choosing, and on most tables it is not.
 *
 * **The three stages are one pipeline, and the caller can take over any of
 * them.** Search, then sort, then cut a page out — done here over `items` by
 * default, and skipped stage by stage through `manual` for a table whose server
 * is doing it. Both paths render the same, which is what stops a table that
 * starts local and grows remote from becoming a second component.
 */
export function DataTable<Row>(rawProps: DataTableProps<Row>) {
  const {
    headers,
    items,
    getRowKey,

    variant = 'outline',
    size = 'sm',
    color = 'primary',
    density = 'compact',
    elevation = 0,
    height,
    maxHeight,
    rowHeight: rowHeightProp,
    striped = false,
    hoverable = true,
    stickyHeader = true,
    caption,
    label,
    empty,

    virtual = true,
    overscan = 8,

    sortable = false,
    sortMode = 'single',
    sort: sortProp,
    defaultSort,
    onSortChange,

    resizable = false,
    columnWidths,
    columnOrder: columnOrderProp,
    defaultColumnOrder,
    onColumnOrderChange,
    reorderable = false,
    defaultColumnWidths,
    onColumnWidthsChange,

    selectionMode = 'none',
    selected,
    defaultSelected,
    onSelectedChange,
    checkboxes = false,
    onRowClick,
    onRowActivate,

    paging = 'scroll',
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    getPageHref,
    pageSize: pageSizeProp,
    defaultPageSize = 25,
    onPageSizeChange,
    pageSizeOptions = [10, 25, 50, 100],
    footer,

    search: searchProp,
    defaultSearch,
    onSearchChange,
    searchable = false,
    searchPlaceholder,
    filter,
    toolbar,
    exportable = false,
    exportFileName = 'table.csv',
    onExport,
    exportEscapeFormulas = true,
    onCellEdit,
    groupBy,
    collapsibleGroups = true,
    defaultCollapsedGroups,

    manual = false,
    rowCount,

    locale,
    className,
    style,
    ...boxProps
  } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale']);

  const messages = useMessages(tableMessages, locale);
  const resolved = resolveLocales(useIntlLocale(locale));
  const reactId = React.useId();

  const rowHeight = rowHeightProp ?? dataRowHeights[density][size];
  const headerHeight = dataHeaderHeights[density][size];
  const padX = paddingXValues[density][size];

  const stages = React.useMemo<ReadonlySet<DataTableStage>>(
    () => new Set(manual === true ? (['sort', 'filter', 'pages'] as const) : manual || []),
    [manual]
  );

  const [uncontrolledOrder, setUncontrolledOrder] = React.useState<readonly string[]>(
    () => defaultColumnOrder ?? []
  );
  const columnOrder = columnOrderProp ?? uncontrolledOrder;

  const setColumnOrder = (next: string[]) => {
    if (columnOrderProp === undefined) {
      setUncontrolledOrder(next);
    }
    onColumnOrderChange?.(next);
  };

  /**
   * The columns as they are actually drawn: ordered, then filtered, then pinned.
   *
   * Pinning is last because it *moves* a column. A frozen column between two
   * scrolling ones would slide over its neighbours rather than hold still, so
   * everything pinned to the start is drawn first and everything pinned to the
   * end last, whatever the order said.
   *
   * An order that names some keys and not others moves only the ones it names:
   * a column added to `columns` after an order was stored appears at its own
   * place instead of vanishing, which is the failure mode of an order that has
   * to list everything.
   */
  const columns = React.useMemo(() => {
    const visible = headers.filter((column) => !column.hidden);

    const named = columnOrder
      .map((key) => visible.find((column) => column.key === key))
      .filter((column): column is DataTableColumn<Row> => column !== undefined);

    const rest = visible.filter((column) => !columnOrder.includes(column.key));
    const ordered = columnOrder.length === 0 ? visible : [...named, ...rest];
    const rank = (column: DataTableColumn<Row>) =>
      column.pinned === 'start' ? 0 : column.pinned === 'end' ? 2 : 1;

    return ordered
      .map((column, index) => ({ column, index }))
      .sort((a, b) => rank(a.column) - rank(b.column) || a.index - b.index)
      .map((entry) => entry.column);
  }, [headers, columnOrder]);

  const hasGroups = columns.some((column) => column.group !== undefined);
  /** How many rows the head takes, which is where the body's row numbers start. */
  const headRows = hasGroups ? 2 : 1;

  const selects = selectionMode !== 'none';
  const multiple = selectionMode === 'multiple';
  const showTicks = selects && checkboxes;
  /*
   * A table a keyboard has something to do in: one that chooses rows, one whose
   * rows open something, or one with a cell that edits. Without a selection the
   * last two had no keyboard path at all — `onRowActivate` answered only a
   * double-click and an editor opened only on one — so it is a grid with a tab
   * stop and an active row in all three, and only the first chooses as it goes.
   */
  const editsCells =
    onCellEdit !== undefined && columns.some((column) => column.editable !== undefined);
  const navigable = selects || onRowActivate !== undefined || editsCells;

  /* -- The rows, and the three stages ------------------------------------- */

  const entries = React.useMemo<RowEntry<Row>[]>(
    () =>
      items.map((row, index) => {
        const identity = getRowKey ? getRowKey(row, index) : index;

        return { row, identity, key: String(identity), origin: index };
      }),
    [items, getRowKey]
  );

  const [uncontrolledSearch, setUncontrolledSearch] = React.useState(defaultSearch ?? '');
  /*
   * The rows follow the query rather than keep up with it. The field shows
   * what was typed at once, and filtering a long table runs in a render React
   * may set aside for the next key: under load the rows can trail the text by
   * a render, and the rows they settle on are the same.
   */
  const query = React.useDeferredValue((searchProp ?? uncontrolledSearch).trim());

  const searchedColumns = React.useMemo(
    () => columns.filter((column) => column.searchable !== false),
    [columns]
  );

  /**
   * Every row folded into one string, once.
   *
   * `searchText` normalizes and case-folds, and `normalize` is not cheap: done
   * inside the filter it ran on every cell of every row for every keystroke,
   * which on a hundred thousand rows of eight columns is eight hundred thousand
   * calls per character typed. The fold depends on the rows and the columns and
   * not on the query, so it is done when *those* change and a keystroke is left
   * with an `includes` over a string that already exists.
   *
   * Kept until the rows or the columns change — not dropped when the field is
   * cleared, which made the next search pay the whole fold again. A table that
   * draws its own search field folds them a slice at a time while the browser
   * is idle, starting once it has mounted, because folding them all at the
   * first key held that key back: a hundred milliseconds on a hundred thousand
   * rows of six columns. Whatever is left when something is searched for is
   * folded then. A table with no field of its own folds them the first time it
   * is searched, and one nobody searches never folds them at all.
   */
  const haystacks = React.useMemo(() => {
    const stacks: string[] = [];

    /** Folds up to `count` more rows, and says whether any are left. */
    const fold = (count: number) => {
      const end = Math.min(entries.length, stacks.length + count);

      for (let index = stacks.length; index < end; index += 1) {
        const row = entries[index].row;

        stacks.push(
          searchHaystack(
            searchedColumns.map((column) =>
              column.value ? column.value(row) : (row as Record<string, unknown>)[column.key]
            )
          )
        );
      }

      return stacks.length < entries.length;
    };

    return {
      fold,
      /** Every row folded, finishing whatever the idle slices left. */
      all: () => {
        fold(Infinity);

        return stacks;
      }
    };
  }, [entries, searchedColumns]);

  const filterStaged = stages.has('filter');

  React.useEffect(() => {
    if (!searchable || filterStaged || searchedColumns.length === 0) {
      return;
    }

    let cancel = () => {};
    const slice = (deadline?: IdleDeadline) => {
      const until = performance.now() + FOLD_BUDGET;
      let more = haystacks.fold(FOLD_ROWS);

      while (
        more &&
        performance.now() < until &&
        (deadline === undefined || deadline.timeRemaining() > 1)
      ) {
        more = haystacks.fold(FOLD_ROWS);
      }

      if (more) {
        cancel = whenIdle(slice, 1000);
      }
    };

    cancel = whenIdle(slice, 1000);

    return () => cancel();
  }, [searchable, filterStaged, searchedColumns.length, haystacks]);

  /*
   * The collator is built once per locale rather than per comparison: building
   * one is the expensive half of `localeCompare`, and a sort of a hundred
   * thousand rows calls it a million times. Once per locale it *resolves* to,
   * so the step out of hydration does not sort every row again for a reader
   * whose runtime speaks what the server wrote — see `resolveLocales`.
   */
  const collator = React.useMemo(
    () => new Intl.Collator(resolved.collator, { numeric: true, sensitivity: 'base' }),
    [resolved.collator]
  );

  const [uncontrolledSort, setUncontrolledSort] = React.useState<readonly DataTableSort[]>(
    defaultSort ?? []
  );
  const sort = sortProp ?? uncontrolledSort;

  /**
   * Every row, in the order the sort puts it.
   *
   * The sort runs over every row and the search over its result, rather than
   * the other way round. A query changes on every keystroke and a sort hardly
   * ever, and sorting the matches ran the whole comparison again for each
   * character typed: about thirty milliseconds of `Intl.Collator.compare` per
   * key on ten thousand rows, and four times that on a phone. The sort is
   * stable and a filter keeps the order it is handed, so the rows that come
   * out, and their order, are the same either way round.
   */
  const ordered = React.useMemo(() => {
    if (stages.has('sort')) {
      return entries;
    }

    return sortRows<RowEntry<Row>>(entries, sort as readonly SortEntry[], (key) => {
      const column = columns.find((entry) => entry.key === key);

      if (!column) {
        return null;
      }

      if (column.compare) {
        return (a, b) => column.compare!(a.row, b.row);
      }

      const read = column.value
        ? column.value
        : (row: Row) => (row as Record<string, unknown>)[column.key];

      return {
        compare: (a, b) => compareValues(read(a.row), read(b.row), collator),
        isEmpty: (entry) => isEmptyValue(read(entry.row))
      };
    });
  }, [entries, sort, columns, collator, stages]);

  /** The sorted rows the search and the caller's `filter` keep, still in sort order. */
  const filtered = React.useMemo(() => {
    if (filterStaged) {
      return ordered;
    }

    const needle = searchText(query);

    // Indexed by `origin`, which is the row's place in `items` and therefore
    // its place in `entries` — so this holds whatever order the rows are in.
    let result = ordered;

    if (needle !== '' && searchedColumns.length > 0) {
      const stacks = haystacks.all();

      result = ordered.filter((entry) => stacks[entry.origin].includes(needle));
    }

    return filter ? result.filter((entry) => filter(entry.row, entry.origin)) : result;
  }, [ordered, query, filter, filterStaged, searchedColumns, haystacks]);

  /* -- Paging -------------------------------------------------------------- */

  const [uncontrolledPage, setUncontrolledPage] = React.useState(defaultPage);
  const [uncontrolledPageSize, setUncontrolledPageSize] = React.useState(defaultPageSize);
  const pageSize = pageSizeProp ?? uncontrolledPageSize;
  const [collapsedGroups, setCollapsedGroups] = React.useState<ReadonlySet<string>>(
    () => new Set(defaultCollapsedGroups ?? [])
  );

  /**
   * The rows gathered under their headings, after the search and the sort.
   *
   * After, and not before: a sorted table stays sorted inside each group, and a
   * filtered one groups only what is left. Groups keep the order their first
   * row appeared in, so the sort decides which heading comes first — except the
   * ungrouped rows, which go above everything, because a heading that says
   * nothing is not a heading a reader can be asked to interpret.
   */
  const groups = React.useMemo(() => {
    if (!groupBy) {
      return null;
    }

    const order: string[] = [];
    const byLabel = new Map<string, RowEntry<Row>[]>();

    for (const entry of filtered) {
      const label = groupBy(entry.row) ?? '';

      if (!byLabel.has(label)) {
        byLabel.set(label, []);
        order.push(label);
      }
      byLabel.get(label)!.push(entry);
    }

    return { order: [...order].sort((a, b) => (a === '' ? -1 : b === '' ? 1 : 0)), byLabel };
  }, [filtered, groupBy]);

  const arranged = React.useMemo(() => {
    if (!groups) {
      return filtered;
    }

    return groups.order.flatMap((label) =>
      collapsedGroups.has(label) ? [] : (groups.byLabel.get(label) ?? [])
    );
  }, [groups, collapsedGroups, filtered]);

  const total = stages.has('pages') ? (rowCount ?? arranged.length) : arranged.length;
  const bounds = pageBounds(total, pageProp ?? uncontrolledPage, pageSize);

  /**
   * Everything the reader is currently looking at, as a file.
   *
   * `filtered` and not `paged`: the search and the sort are what the reader
   * narrowed the table to, and the page is only how much of it fits — a file
   * of page 3 is not a file anybody asked for.
   */
  const exportCsv = () => {
    const shown = columns.filter((column) => column.exportable !== false);

    const header = shown.map((column) =>
      typeof column.label === 'string' ? column.label : column.key
    );

    const body = filtered.map((entry) =>
      shown.map((column) =>
        column.exportValue
          ? column.exportValue(entry.row)
          : column.value
            ? column.value(entry.row)
            : (entry.row as Record<string, unknown>)[column.key]
      )
    );

    const csv = toCsv([header, ...body], { escapeFormulas: exportEscapeFormulas });

    if (onExport) {
      onExport(csv);
      return;
    }

    downloadText(csv, exportFileName, 'text/csv;charset=utf-8');
  };

  const paged = React.useMemo(() => {
    if (paging !== 'pages' || stages.has('pages')) {
      return arranged;
    }

    return arranged.slice(bounds.start, bounds.end);
  }, [arranged, paging, stages, bounds.start, bounds.end]);

  /** Where a displayed row sits in the sorted, filtered order — what `render` is told. */
  const displayOffset = paging === 'pages' ? bounds.start : 0;

  /*
   * The displayed keys, once.
   *
   * Everything about selecting is a question about this list — is the range
   * between these two, is every one of them chosen, how many are — and in
   * `scroll` mode it is every row the table has. Recomputing it inside a
   * pointermove handler is the difference between a drag that keeps up and one
   * that walks a hundred thousand strings sixty times a second.
   */
  const pagedKeys = React.useMemo(() => paged.map((entry) => entry.key), [paged]);
  /**
   * Where each row on this page sits in it, by key. A grouped body asks that of
   * every row of every group on each render, and answering by searching the
   * page each time made a selection in a five-thousand-row grouped table cost
   * tens of millions of comparisons.
   */
  const pageIndex = React.useMemo(
    () => new Map(pagedKeys.map((rowKey, index) => [rowKey, index])),
    [pagedKeys]
  );
  const byKey = React.useMemo(() => new Map(entries.map((entry) => [entry.key, entry])), [entries]);

  /* -- Selection ----------------------------------------------------------- */

  const [uncontrolledSelected, setUncontrolledSelected] = React.useState<readonly React.Key[]>(
    defaultSelected ?? []
  );
  const selectedValues = selected ?? uncontrolledSelected;
  const selectedKeys = React.useMemo(() => new Set(selectedValues.map(String)), [selectedValues]);

  const [activeKey, setActiveKey] = React.useState<string | null>(null);
  const anchorRef = React.useRef<string | null>(null);

  /*
   * The pointer handlers and the two window listeners a drag installs all need
   * the current rows, and none of them can be re-bound on every render without
   * tearing a drag in half. They read this instead.
   */
  const latest = React.useRef({
    paged,
    pagedKeys,
    pageIndex,
    byKey,
    selectedKeys,
    selectedValues,
    multiple
  });
  // Read by handlers and by window listeners, never during a render — and
  // re-binding those per render is what a drag cannot survive.
  // eslint-disable-next-line react-hooks/refs
  latest.current = { paged, pagedKeys, pageIndex, byKey, selectedKeys, selectedValues, multiple };

  /**
   * Turns a set of string keys back into what the caller handed over.
   *
   * The keys are strings because that is what a `Set` and a range can be built
   * out of, and `2` and `'2'` are the same string — so the identity that goes
   * back out has to be looked up rather than cast, exactly as TreeView keeps
   * its values beside its keys.
   */
  const commitSelection = React.useCallback(
    (keys: readonly string[]) => {
      const chosen: React.Key[] = [];
      const rows: Row[] = [];
      // A table the caller pages only holds the page it was given, so a key
      // chosen on another page has no row here. It is kept as the identity it
      // already had rather than dropped: every Ctrl-click, range and header tick
      // on page 2 used to throw away what was chosen on page 1.
      const held = stages.has('pages')
        ? new Map(latest.current.selectedValues.map((value) => [String(value), value]))
        : null;

      for (const key of keys) {
        const entry = latest.current.byKey.get(key);

        if (entry) {
          chosen.push(entry.identity);
          rows.push(entry.row);
        } else if (held?.has(key)) {
          chosen.push(held.get(key) as React.Key);
        }
      }

      if (selected === undefined) {
        setUncontrolledSelected(chosen);
      }

      onSelectedChange?.(chosen, rows);
    },
    [selected, onSelectedChange, stages]
  );

  /** Replaces the selection with one row, which is what a plain click does. */
  const selectOnly = React.useCallback(
    (key: string) => {
      anchorRef.current = key;
      commitSelection([key]);
    },
    [commitSelection]
  );

  const toggleKey = React.useCallback(
    (key: string) => {
      const current = latest.current.selectedKeys;
      const next = new Set(current);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      anchorRef.current = key;
      commitSelection([...next]);
    },
    [commitSelection]
  );

  /** Shift: the run between the anchor and here, replacing what was chosen. */
  const selectRange = React.useCallback(
    (key: string, additive: boolean) => {
      const { pagedKeys: order, pageIndex: positions } = latest.current;
      const anchor = anchorRef.current ?? order[0];

      if (anchor === undefined) {
        return;
      }

      // Through the positions, not along the list: a drag takes the run again
      // for every row it reaches, and two walks over every key in the table to
      // find the ends was the cost of each one.
      const run = keysBetween(order, anchor, key, positions);

      if (run.length === 0) {
        // The anchor is not displayed — on another page, or hidden by a
        // search — so there is no run to take. The row still answers, as a
        // plain press or a Ctrl press would, and becomes the anchor.
        if (positions.has(key)) {
          anchorRef.current = key;
          commitSelection(additive ? [...new Set([...latest.current.selectedKeys, key])] : [key]);
        }

        return;
      }

      commitSelection(additive ? [...new Set([...latest.current.selectedKeys, ...run])] : run);
    },
    [commitSelection]
  );

  /* -- The scrolling body -------------------------------------------------- */

  const viewportRef = React.useRef<HTMLDivElement | null>(null);
  const bodyRef = React.useRef<HTMLTableSectionElement | null>(null);
  const tableRef = React.useRef<HTMLTableElement | null>(null);
  /** The row a finger went down on, which its `click` chooses. */
  const touchedKey = React.useRef<string | null>(null);

  const bounded = height !== undefined || maxHeight !== undefined;
  const grouped = groupBy !== undefined;
  // Never while grouping: the window arithmetic counts every child of `<tbody>`
  // as one row of `rowHeight`, and a heading row is one more than that. A
  // grouped table renders all of its rows, which is the honest trade — the two
  // are for different sizes of table anyway.
  const virtualized = virtual && bounded && paged.length > 0 && !groupBy;

  /*
   * `virtual` is on by default and does nothing without a bound or with a
   * `groupBy`, so a table of ten thousand rows that draws every one of them
   * looks, from its props, like a table that does not. Nothing on the screen
   * says why the page is slow, so the developer is told in the console, once
   * per table, and a production build says nothing. A caller who turned
   * `virtual` off has already said that every row is meant to be drawn.
   */
  const unwindowed = virtual && !virtualized && paged.length > UNWINDOWED_ROWS ? paged.length : 0;
  const warnedUnwindowed = React.useRef(false);

  React.useEffect(() => {
    if (process.env.NODE_ENV === 'production' || unwindowed === 0 || warnedUnwindowed.current) {
      return;
    }

    warnedUnwindowed.current = true;
    console.warn(
      `Neba: a DataTable is drawing ${unwindowed} rows at once, because ${
        grouped ? 'a grouped table is never virtual' : 'nothing bounds its height'
      }. ${
        grouped
          ? 'Page it with paging="pages", or leave groupBy off and give it a height or a maxHeight'
          : 'Give it a height or a maxHeight to draw only the rows on screen, or page it with paging="pages"'
      }. Pass virtual={false} if every row is meant to be drawn.`
    );
  }, [unwindowed, grouped]);

  const [viewportHeight, setViewportHeight] = React.useState(0);

  useLayoutEffectOnClient(() => {
    const node = viewportRef.current;

    if (!node || !virtualized) {
      return;
    }

    setViewportHeight(node.clientHeight);

    return observeResize(node, (entry) => setViewportHeight(entry.contentRect.height));
  }, [virtualized]);

  /**
   * Where a scroll goes: to the body, which keeps the scroll position and cuts
   * the window from it, so a scroll draws the rows and not the table around
   * them. See `DataTableBody`.
   */
  const scrollSinkRef = React.useRef<((top: number) => void) | null>(null);

  const handleScroll = React.useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      if (virtualized) {
        scrollSinkRef.current?.(event.currentTarget.scrollTop);
      }
    },
    [virtualized]
  );

  /* -- Column widths ------------------------------------------------------- */

  const [uncontrolledWidths, setUncontrolledWidths] = React.useState<Record<string, number>>(
    defaultColumnWidths ?? {}
  );
  const widths = columnWidths ?? uncontrolledWidths;

  const setWidths = React.useCallback(
    (next: Record<string, number>) => {
      if (columnWidths === undefined) {
        setUncontrolledWidths(next);
      }

      onColumnWidthsChange?.(next);
    },
    [columnWidths, onColumnWidthsChange]
  );

  const headRefs = React.useRef(new Map<string, HTMLTableCellElement>());

  // A table that unmounts mid-resize would otherwise leave the document's text
  // selection taken away, with nothing left to put it back.
  const resizeRef = React.useRef<(() => void) | null>(null);
  const reorderRef = React.useRef<ReturnType<typeof beginPointerDrag> | null>(null);
  const [movingKey, setMovingKey] = React.useState<string | null>(null);
  const [dropKey, setDropKey] = React.useState<string | null>(null);
  // The same two, for the end of the drag to read. The commit used to be worked
  // out inside the state updaters, and an updater has to be pure: StrictMode
  // calls each one twice, which reported the new order twice.
  const movingRef = React.useRef<string | null>(null);
  const dropRef = React.useRef<string | null>(null);

  React.useEffect(
    () => () => {
      resizeRef.current?.();
      reorderRef.current?.();
    },
    []
  );

  /**
   * Drags one header along the row to move its column.
   *
   * The drop target is worked out from the header cells that are already on
   * screen — `headRefs` holds every one — rather than from the widths, because
   * a column with no explicit width is only as wide as the browser decided and
   * the widths table does not know that number.
   *
   * It starts at a threshold rather than at the press: a header is a control,
   * and a table whose columns move when a reader meant to sort is worse than
   * one whose columns do not move at all. Pinned headers are not draggable,
   * since where they sit is what pinning decided.
   */
  const startReorder = (key: string, event: React.PointerEvent<HTMLTableCellElement>) => {
    if (event.button !== 0) {
      return;
    }

    const cell = event.currentTarget;
    const startX = event.clientX;
    let armed = false;

    // Not captured, for the reason the row drag gives: the press may be a sort,
    // and a click captured to the header never reaches its button.
    reorderRef.current = beginPointerDrag({
      target: cell,
      pointerId: event.pointerId,
      capture: false,
      onMove: (moveEvent) => {
        if (!armed) {
          if (Math.abs(moveEvent.clientX - startX) < 6) {
            return;
          }
          armed = true;
          movingRef.current = key;
          setMovingKey(key);
        }

        const over = columns.find((column) => {
          if (column.pinned) {
            return false;
          }
          const node = headRefs.current.get(column.key);
          if (!node) {
            return false;
          }
          const box = node.getBoundingClientRect();

          return moveEvent.clientX >= box.left && moveEvent.clientX <= box.right;
        });

        dropRef.current = over && over.key !== key ? over.key : null;
        setDropKey(dropRef.current);
      },
      onEnd: () => {
        const moving = movingRef.current;
        const target = dropRef.current;

        reorderRef.current = null;
        movingRef.current = null;
        dropRef.current = null;
        setMovingKey(null);
        setDropKey(null);

        if (moving && target && moving !== target) {
          const keys = columns.map((column) => column.key);
          const from = keys.indexOf(moving);
          const to = keys.indexOf(target);

          keys.splice(to, 0, ...keys.splice(from, 1));
          setColumnOrder(keys);
        }
      }
    });
  };

  /**
   * A drag freezes every column, not just the one being pulled.
   *
   * Until the first drag most columns have no width of their own and share
   * what is left — which means widening one would narrow all the others by the
   * same amount, and the reader would watch four columns move to resize one. So
   * the first `pointerdown` reads what the browser has actually laid out and
   * writes all of it down; from then on every column is explicit and a drag
   * moves exactly one boundary.
   *
   * What is written down is each cell's layout width, and the pointer's travel
   * is divided by the scale the table is drawn at: inside a scaled ancestor —
   * a Mockup's screen, a zoom entrance — the drawn widths are a fraction of the
   * ones a column is set to, so the first press shrank every column to that
   * fraction and the boundary then fell behind the pointer.
   */
  const frozenWidths = () => {
    const frozen: Record<string, number> = { ...widths };

    for (const column of columns) {
      const cell = headRefs.current.get(column.key);

      if (cell && frozen[column.key] === undefined) {
        frozen[column.key] = cell.offsetWidth;
      }
    }

    return frozen;
  };

  const widthFloor = (key: string) =>
    columns.find((column) => column.key === key)?.minWidth ?? minColumnWidth;

  const startResize = (key: string, event: React.PointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const handle = event.currentTarget;
    const frozen = frozenWidths();
    const pulled = headRefs.current.get(key);
    const scale = pulled ? drawnScale(pulled).x : 1;
    const rtl = getComputedStyle(handle).direction === 'rtl';
    const startX = event.clientX;
    const startWidth = frozen[key] ?? defaultColumnWidth;
    const floor = widthFloor(key);

    resizeRef.current = beginPointerDrag({
      target: handle,
      pointerId: event.pointerId,
      onMove: (moveEvent) => {
        const delta = ((moveEvent.clientX - startX) / scale) * (rtl ? -1 : 1);

        setWidths({ ...frozen, [key]: Math.max(floor, Math.round(startWidth + delta)) });
      },
      onEnd: () => {
        resizeRef.current = null;
      }
    });
  };

  /**
   * The arrow keys on a boundary, a step at a time. The first press freezes
   * every column, as the first drag does, so that it moves one boundary.
   */
  const nudgeWidth = (key: string, event: React.KeyboardEvent<HTMLSpanElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const wider = (event.key === 'ArrowRight') !== rtl;
    const frozen = frozenWidths();
    const from = frozen[key] ?? defaultColumnWidth;

    setWidths({
      ...frozen,
      [key]: Math.max(widthFloor(key), from + (wider ? KEYBOARD_STEP : -KEYBOARD_STEP))
    });
  };

  // React moves a heading's cell to reorder the row, and a focused element that
  // is moved loses the focus. The heading a keyboard just moved takes it back.
  const refocusKey = React.useRef<string | null>(null);

  /**
   * Alt and an arrow on a heading moves its column one place, as dragging it
   * over its neighbour does. A pinned neighbour stays where pinning put it, so
   * the move stops there.
   */
  const moveColumnByKey = (key: string, event: React.KeyboardEvent<HTMLElement>) => {
    if (!event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
      return;
    }
    event.preventDefault();

    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
    const keys = columns.map((column) => column.key);
    const from = keys.indexOf(key);
    const neighbour = columns[from + step];

    if (!neighbour || neighbour.pinned) {
      return;
    }

    keys.splice(from + step, 0, ...keys.splice(from, 1));
    refocusKey.current = key;
    setColumnOrder(keys);
  };

  useLayoutEffectOnClient(() => {
    const key = refocusKey.current;

    if (key === null) {
      return;
    }
    refocusKey.current = null;

    const cell = headRefs.current.get(key);
    const target = cell?.querySelector<HTMLElement>('button') ?? cell;

    if (target && target !== document.activeElement) {
      target.focus();
    }
  });

  /** A double-click gives the column back whatever width it had before. */
  const resetWidth = (key: string) => {
    const next = { ...widths };

    delete next[key];
    setWidths(next);
  };

  /* -- Sorting ------------------------------------------------------------- */

  const applySort = (key: string, additive: boolean) => {
    const next = nextSort(sort as readonly SortEntry[], key, additive && sortMode === 'multiple');

    if (sortProp === undefined) {
      setUncontrolledSort(next);
    }

    onSortChange?.(next);
  };

  const sortFor = (key: string) => sort.find((entry) => entry.key === key);

  /* -- Moving about -------------------------------------------------------- */

  /**
   * Puts a row on screen inside a bounded table by measuring rather than by
   * `scrollIntoView`.
   *
   * The row may not be in the DOM at all — that is the whole point of the
   * virtual mode — and even when it is, `scrollIntoView` would slide it under
   * the sticky header, which is not "in view".
   */
  const revealRow = React.useCallback(
    (key: string, index: number) => {
      const node = viewportRef.current;
      const body = bodyRef.current;

      if (!node || !body) {
        return;
      }

      const row = rowElement(body, key);

      // The page is what scrolls, and nothing is virtual without a bound, so the
      // row is drawn and the browser knows how far every ancestor has to move.
      if (!bounded) {
        row?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return;
      }

      // Measured from the top of what scrolls rather than counted from zero: the
      // caption and the head sit above the first row, and a grouped table has a
      // heading above each group. A row the window has not drawn is still a
      // whole number of rows below the top of the body, spacer included.
      //
      // Heights are read unrounded and the scroll is rounded outward: `offsetHeight`
      // rounds a row of 32.2px down to 32, and WebKit drops the fraction of a
      // scroll offset, so a row whose edge fell between two pixels was left
      // more than a pixel under the edge of the box.
      const origin = node.getBoundingClientRect().top + node.clientTop - node.scrollTop;
      const box = (row ?? body).getBoundingClientRect();
      const top = box.top - origin + (row ? 0 : index * rowHeight);
      const bottom = top + (row ? box.height : rowHeight);
      const covered = stickyHeader
        ? (tableRef.current?.tHead?.getBoundingClientRect().height ?? 0)
        : 0;

      if (top < node.scrollTop + covered) {
        node.scrollTop = Math.max(0, Math.floor(top - covered));
      } else if (bottom > node.scrollTop + node.clientHeight) {
        node.scrollTop = Math.ceil(bottom - node.clientHeight);
      }
    },
    [bounded, stickyHeader, rowHeight]
  );

  const moveActive = (index: number, event: React.KeyboardEvent, choose = true) => {
    const rows = latest.current.paged;
    const target = Math.min(Math.max(index, 0), rows.length - 1);
    const entry = rows[target];

    if (!entry) {
      return;
    }

    event.preventDefault();
    setActiveKey(entry.key);
    revealRow(entry.key, target);

    if (!selects) {
      return;
    }

    if (event.shiftKey && latest.current.multiple) {
      selectRange(entry.key, false);
    } else if (choose && !event.ctrlKey && !event.metaKey) {
      selectOnly(entry.key);
    }
  };

  /**
   * Home, End and the two Page keys move the viewport, and the active row with
   * it, and choose nothing.
   *
   * They are the one group that reads as *"take me somewhere"* rather than
   * *"choose the next one"*: a reader who has ticked a row and then wants to see
   * what is at the bottom of a thousand of them is asking about the scrollbar,
   * and choosing on the way would throw the tick away. The active row goes
   * along, as it does under Ctrl and an arrow, because an active row left
   * behind made the next arrow jump back to where the reader had been. Shift
   * still extends the run, as it does with the arrows.
   *
   * A table that is not `bounded` scrolls with the page, and the browser already
   * does the right thing with all four — so they are left alone rather than
   * taken and turned into nothing.
   */
  const scrollViewport = (
    to: 'start' | 'end' | number,
    index: number,
    event: React.KeyboardEvent
  ) => {
    const node = viewportRef.current;

    if (!node || !bounded) {
      return;
    }

    event.preventDefault();

    const furthest = Math.max(0, node.scrollHeight - node.clientHeight);
    const next = to === 'start' ? 0 : to === 'end' ? furthest : node.scrollTop + to;

    node.scrollTop = Math.min(Math.max(next, 0), furthest);
    moveActive(index, event, false);
  };

  function handleKeyDown(event: React.KeyboardEvent<HTMLTableElement>) {
    // Only when the *table* has the focus. A sortable heading is a real button
    // inside this element, and its Enter and its Space belong to it — a table
    // that answered them here would sort a column and open a row at once.
    if (!navigable || event.target !== event.currentTarget) {
      return;
    }

    const rows = latest.current.paged;

    if (rows.length === 0) {
      return;
    }

    const index = activeKey === null ? -1 : (latest.current.pageIndex.get(activeKey) ?? -1);
    /*
     * The box measured on the press rather than kept: only a virtual body
     * measures itself as it goes, and a bounded table that is not virtual went
     * on paging by ten rows whatever its height. Less the header a sticky one
     * lays over the top of the rows.
     */
    const viewport = viewportRef.current;
    const covered = stickyHeader
      ? (tableRef.current?.tHead?.getBoundingClientRect().height ?? 0)
      : 0;
    const room = viewport ? viewport.clientHeight - covered : 0;
    const perScreen = Math.max(1, Math.floor((room > 0 ? room : rowHeight * 10) / rowHeight) - 1);

    switch (event.key) {
      case 'ArrowDown':
        moveActive(index + 1, event);
        break;
      case 'ArrowUp':
        moveActive(index === -1 ? 0 : index - 1, event);
        break;
      case 'Home':
        scrollViewport('start', 0, event);
        break;
      case 'End':
        scrollViewport('end', rows.length - 1, event);
        break;
      // A whole screen less one row, which is `perScreen` — the row that was at
      // the bottom is at the top, so there is something in common between the
      // screen that left and the one that arrived.
      case 'PageDown':
        scrollViewport(perScreen * rowHeight, Math.max(index, 0) + perScreen, event);
        break;
      case 'PageUp':
        scrollViewport(-perScreen * rowHeight, Math.max(index, 0) - perScreen, event);
        break;
      case ' ':
        // Space is the one key that chooses without moving, and the reason the
        // arrows can be told to move without choosing.
        if (selects && index !== -1) {
          event.preventDefault();

          if ((event.ctrlKey || event.metaKey) && multiple) {
            toggleKey(rows[index].key);
          } else {
            selectOnly(rows[index].key);
          }
        }
        break;
      case 'a':
      case 'A':
        if (selects && (event.ctrlKey || event.metaKey) && multiple) {
          event.preventDefault();
          // Adds the rows on show, as the header tick does, so a row chosen on
          // another page stays chosen.
          commitSelection([
            ...new Set([...latest.current.selectedKeys, ...latest.current.pagedKeys])
          ]);
        }
        break;
      case 'Escape':
        if (selects) {
          event.preventDefault();
          commitSelection([]);
        }
        break;
      case 'Enter':
        if (index !== -1 && onRowActivate) {
          event.preventDefault();
          onRowActivate(rows[index].row, displayOffset + index);
        }
        break;
      // The spreadsheet's key for "edit this", and the one way into an editor
      // that does not need a pointer: the first cell of the active row that
      // edits.
      case 'F2': {
        const entry = rows[index];
        const column = entry ? columns.find((each) => canEdit(each, entry.row)) : undefined;

        if (entry && column) {
          event.preventDefault();
          openEditor(entry.key, column.key);
        }
        break;
      }
      default:
        break;
    }
  }

  /* -- Dragging a range ---------------------------------------------------- */

  /**
   * Which row a pointer is over, worked out from where the body starts.
   *
   * Every row is `rowHeight` tall and the spacer standing in for the rows above
   * is a whole number of them, so the whole `<tbody>` is a linear map from a
   * y coordinate to an index — including over the rows that are not rendered.
   * That is what makes a drag that scrolls work at all: hit-testing the DOM
   * would find nothing where the spacer is.
   */
  const rowIndexAt = React.useCallback(
    (clientY: number) => {
      const body = bodyRef.current;
      const rows = latest.current.paged;

      if (!body || rows.length === 0) {
        return null;
      }

      // A grouped table has a heading above each group, so the body stops being
      // a linear map — but it is never virtual either, so every row is drawn and
      // the row under the pointer can be found by where it is. The last row that
      // starts above the pointer, so a heading counts as the end of the group
      // over it.
      if (grouped) {
        const drawn = body.querySelectorAll<HTMLElement>('tr[data-neba-row]');
        let low = 0;
        let high = drawn.length - 1;
        let found = 0;

        while (low <= high) {
          const middle = (low + high) >> 1;

          if (drawn[middle].getBoundingClientRect().top <= clientY) {
            found = middle;
            low = middle + 1;
          } else {
            high = middle - 1;
          }
        }

        return Math.min(found, rows.length - 1);
      }

      const top = body.getBoundingClientRect().top;
      const index = Math.floor((clientY - top) / rowHeight);

      return Math.min(Math.max(index, 0), rows.length - 1);
    },
    [rowHeight, grouped]
  );

  /**
   * A drag in progress: where the pointer is, how fast the body is running
   * under it, and the frame that keeps doing both.
   *
   * `stop` is stored beside them rather than rebuilt: it is what an unmount
   * calls, and a `useCallback` cannot promise the identity the running gesture
   * was started with.
   */
  const dragRef = React.useRef<{
    y: number;
    speed: number;
    frame: number | null;
    stop: () => void;
    /** The row the run last reached, so a pointer moving inside it commits nothing. */
    key: string;
  } | null>(null);

  /** Takes the run from the anchor to whichever row the pointer is over. */
  const dragTo = React.useCallback(
    (clientY: number) => {
      const index = rowIndexAt(clientY);
      const entry = index === null ? undefined : latest.current.paged[index];
      const drag = dragRef.current;

      // A `pointermove` arrives every frame the pointer moves, and most of them
      // are still inside the row the last one reached. Committing those would
      // report the same selection to `onSelectedChange` dozens of times a second.
      if (!entry || (drag && drag.key === entry.key)) {
        return;
      }

      if (drag) {
        drag.key = entry.key;
      }

      setActiveKey(entry.key);
      selectRange(entry.key, false);
    },
    [rowIndexAt, selectRange]
  );

  const dragToRef = React.useRef(dragTo);
  // The listeners a drag installs must not be re-bound while it is running, or
  // the drag tears in half — and a re-render mid-drag is the ordinary case
  // here, since the selection is what changes. They read the latest callback
  // through this instead. Nothing renders from it, so a stale read shows
  // nothing stale.
  // eslint-disable-next-line react-hooks/refs
  dragToRef.current = dragTo;

  /**
   * A drag that reaches the edge keeps going.
   *
   * Without it, dragging a range can only ever take what was already on screen
   * — and a table with a bounded height is exactly the one where the run you
   * want is longer than the viewport. The speed is how far past the edge the
   * pointer is, capped, so easing off slows the scroll instead of stopping it.
   */
  const startDrag = (event: React.PointerEvent<HTMLTableRowElement>, key: string) => {
    const table = tableRef.current;

    if (dragRef.current || !table) {
      return;
    }

    const clientY = event.clientY;

    const move = (event: PointerEvent) => {
      const drag = dragRef.current;
      const node = viewportRef.current;

      if (!drag) {
        return;
      }

      drag.y = event.clientY;

      if (node && bounded) {
        const rect = node.getBoundingClientRect();
        const above = rect.top + rowHeight - drag.y;
        const below = drag.y - (rect.bottom - rowHeight);

        drag.speed = above > 0 ? -Math.min(above, 40) : below > 0 ? Math.min(below, 40) : 0;
      }

      // While the body is running, its frame takes the run once it has
      // scrolled, from wherever the pointer has got to by then. Taking it here
      // as well was a second selection in the same frame: new arrays, a new
      // set, a second report to `onSelectedChange` and a second render. A
      // `pointermove` is already one per frame, so outside the loop this is
      // the one commit a frame gets, with no frame of latency added to it.
      if (drag.frame !== null && drag.speed !== 0) {
        return;
      }

      dragToRef.current(drag.y);

      // Also what starts the body again after the loop stopped at the end of
      // the rows, so a pointer that moves can still scroll it further.
      if (drag.speed !== 0 && drag.frame === null) {
        drag.frame = requestAnimationFrame(step);
      }
    };

    const step = () => {
      const drag = dragRef.current;
      const node = viewportRef.current;

      if (!drag || !node || drag.speed === 0) {
        if (drag) {
          drag.frame = null;
        }

        return;
      }

      const from = node.scrollTop;

      node.scrollTop = from + drag.speed;

      const moved = node.scrollTop !== from;

      // The rows have moved under a pointer that has not, so the run has to be
      // taken again from where it now points. Once more on the frame that moved
      // nothing too, for wherever the pointer went while the loop was the one
      // taking the run.
      dragToRef.current(drag.y);

      // A body that did not move has reached the end of the rows. Going on
      // wrote the same `scrollTop` and measured the same boxes every frame for
      // as long as the button was held, so the loop stops here and the next
      // `pointermove` starts it again.
      drag.frame = moved ? requestAnimationFrame(step) : null;
    };

    let release = () => {};

    const stop = () => {
      const drag = dragRef.current;

      if (drag?.frame !== null && drag?.frame !== undefined) {
        cancelAnimationFrame(drag.frame);
      }

      dragRef.current = null;
      release();
    };

    dragRef.current = { y: clientY, speed: 0, frame: null, stop, key };

    /*
     * Heard on the document and not captured. Capture to the row would be lost
     * the moment a virtual body unmounts it, and this is the one drag whose
     * whole point is to scroll the body past where it started; capture to the
     * table sends the `click` and `dblclick` that end a plain press to the table
     * instead of the row, so `onRowClick`, `onRowActivate` and a cell's editor
     * never heard a mouse in a table that selects more than one row.
     *
     * The auto-scroll frame below stays here and is deliberately not something
     * `beginPointerDrag` grew an option for. That helper has no
     * `requestAnimationFrame` in it because coalescing `pointermove` would cost
     * a frame of latency for nothing; this loop runs when the pointer is *not*
     * moving, which is the opposite case and belongs to the one gesture that
     * has it.
     */
    release = beginPointerDrag({
      target: table,
      pointerId: event.pointerId,
      onMove: move,
      onEnd: stop,
      capture: false,
      mark: false
    });
  };

  // A table that unmounts mid-drag would otherwise leave the listeners, the
  // page's text selection and a running frame behind.
  React.useEffect(() => () => dragRef.current?.stop(), []);

  /* -- Pressing a row ------------------------------------------------------ */

  function handleRowPointerDown(
    entry: RowEntry<Row>,
    event: React.PointerEvent<HTMLTableRowElement>
  ) {
    // Whatever a finger last went down on, it is not this press: one that went
    // on to scroll never had a `click` to clear it, and a later tap on that
    // row's tick would otherwise choose the row alone.
    touchedKey.current = null;

    if (!selects) {
      // A pointer press still says where the arrows go on from, in a table the
      // keyboard can act on, and it chooses nothing.
      if (navigable && !(event.target as HTMLElement).closest(PRESSABLE_IN_CELL)) {
        setActiveKey(entry.key);
      }
      return;
    }

    // Anything pressable inside a cell keeps its press: a tick, a row menu, a
    // link. The row is what is left over. The roles are on the list because a
    // Base UI Checkbox, Switch or Radio is a `<span>` that only carries one, and
    // a press on the row's own tick would otherwise replace the selection just
    // before the tick added to it.
    if ((event.target as HTMLElement).closest(PRESSABLE_IN_CELL)) {
      return;
    }

    // A finger that lands on a row is as often the start of a scroll as a
    // choice, and choosing on the way down replaced the selection every time
    // someone scrolled the table. So a touch chooses on `click`, which the
    // browser does not send when the finger went on to scroll.
    if (event.pointerType === 'touch') {
      touchedKey.current = entry.key;
      return;
    }

    // The table is the tab stop, not the row — a virtual body cannot hold one,
    // because the row that had it is unmounted the moment it scrolls away.
    tableRef.current?.focus({ preventScroll: true });
    setActiveKey(entry.key);

    if (event.button === 2) {
      // A right-click on a row outside the selection takes the selection with
      // it, so the menu that follows is about what was pressed. On a row that
      // is already chosen it changes nothing, which is what keeps "act on all
      // of these" possible.
      if (!latest.current.selectedKeys.has(entry.key)) {
        selectOnly(entry.key);
      }

      return;
    }

    if (event.button !== 0) {
      return;
    }

    if (event.shiftKey && multiple) {
      event.preventDefault();
      selectRange(entry.key, event.ctrlKey || event.metaKey);

      return;
    }

    if ((event.ctrlKey || event.metaKey) && multiple) {
      toggleKey(entry.key);

      return;
    }

    selectOnly(entry.key);

    if (multiple) {
      startDrag(event, entry.key);
    }
  }

  /* -- The tick column ----------------------------------------------------- */

  const chosenHere = React.useMemo(
    () => pagedKeys.reduce((count, key) => (selectedKeys.has(key) ? count + 1 : count), 0),
    [pagedKeys, selectedKeys]
  );
  const allChosen = pagedKeys.length > 0 && chosenHere === pagedKeys.length;

  /*
   * The header tick works on the rows that are *displayed*, not on every row
   * there is. On page 3 of a filtered table it chooses page 3 — which is what
   * the tick is sitting above — and a row chosen on page 2 stays chosen, which
   * is why it unticks by subtraction rather than by emptying the set.
   */
  const toggleAll = () => {
    if (allChosen) {
      const here = new Set(pagedKeys);

      commitSelection([...selectedKeys].filter((key) => !here.has(key)));
    } else {
      commitSelection([...new Set([...selectedKeys, ...pagedKeys])]);
    }
  };

  /* -- Geometry ------------------------------------------------------------ */

  const tickWidth = dataTickWidths[size];
  const explicitWidth = (column: DataTableColumn<Row>) => widths[column.key] ?? column.width;
  const minTableWidth =
    (showTicks ? tickWidth : 0) +
    columns.reduce((sum, column) => sum + (explicitWidth(column) ?? minColumnWidth), 0);

  /**
   * An empty column at the end, once every real column has a width of its own.
   *
   * With `table-layout: fixed`, space the columns do not claim is handed back
   * to them — so on a wide screen a 120px column is not 120px, and dragging one
   * boundary would move all of them. The filler claims the slack instead, which
   * is what makes a dragged width the width it says it is. It only exists when
   * there is slack to claim: a table with any flexible column has none.
   */
  const filler =
    columns.length > 0 && columns.every((column) => explicitWidth(column) !== undefined);

  const columnCount = columns.length + (showTicks ? 1 : 0) + (filler ? 1 : 0);

  /** Adjacent columns carrying the same `group`, merged into one heading. */
  const groupRuns = React.useMemo(() => {
    const runs: { label: string | undefined; span: number; from: number }[] = [];

    columns.forEach((column, index) => {
      const previous = runs[runs.length - 1];

      if (previous && previous.label !== undefined && previous.label === column.group) {
        previous.span += 1;
      } else {
        runs.push({ label: column.group, span: 1, from: index });
      }
    });

    return runs;
  }, [columns]);

  /**
   * Where each pinned column comes to rest — the sum of the widths of whatever
   * is pinned to the same edge before it, plus the tick column at the start.
   *
   * A pinned column that never said how wide it is has no number to add, so it
   * is measured at the default. That is why the prop's documentation asks for a
   * `width`: guessing here is how a frozen column ends up one pixel over its
   * neighbour on somebody else's screen.
   *
   * Kept while only the widths of columns that scroll change: every row is
   * drawn with these, and a boundary dragged between two scrolling columns
   * moved nothing here but drew every row in the window again on each frame of
   * the drag.
   */
  const pinnedWidths = columns
    .filter((column) => column.pinned)
    .map((column) => explicitWidth(column) ?? '')
    .join(',');

  const pinOffsets = React.useMemo<PinOffsets>(() => {
    const start = new Map<string, number>();
    const end = new Map<string, number>();

    let head = showTicks ? tickWidth : 0;
    for (const column of columns) {
      if (column.pinned === 'start') {
        start.set(column.key, head);
        head += explicitWidth(column) ?? defaultColumnWidth;
      }
    }

    let tail = 0;
    for (let index = columns.length - 1; index >= 0; index -= 1) {
      const column = columns[index];
      if (column.pinned === 'end') {
        end.set(column.key, tail);
        tail += explicitWidth(column) ?? defaultColumnWidth;
      }
    }

    return { start, end };
    // `widths` is what `explicitWidth` reads, and `pinnedWidths` is the part of
    // it that moves anything here: a dragged boundary has to move everything
    // pinned behind it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns, pinnedWidths, showTicks, tickWidth]);

  const pinStyle = (column: DataTableColumn<Row>, header: boolean): React.CSSProperties =>
    columnPinStyle(column, pinOffsets, header);

  /**
   * The tick column is frozen with the columns pinned to the start. They are
   * offset by its width already, so a tick column left to scroll away opened a
   * gap of that width in front of them for the content to show through.
   */
  const pinsStart = columns.some((column) => column.pinned === 'start');
  const tickPinStyle = (header: boolean): React.CSSProperties =>
    pinsStart ? pinnedStyle('start', 0, header) : {};

  /* -- Styles -------------------------------------------------------------- */

  // Kept between renders, since every row is drawn with it.
  const cellStyle = React.useMemo<React.CSSProperties>(
    () => ({
      padding: `0 ${padX}`,
      borderBottom: '1px solid var(--n-line)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }),
    [padX]
  );

  const headCellStyle: React.CSSProperties = {
    ...cellStyle,
    height: `${headerHeight}px`,
    backgroundColor: 'var(--n-panel-press)',
    // Inline for the reason the padding and the background are — see the note on
    // Table's `cellStyle`. `.vp-doc th` and `.prose th` both write `color`, and
    // both outrank a one-class utility, so a header styled with `text-*` comes
    // out in the host's ink rather than the library's. `--n-cell-ink` is the way
    // back in for a caller, since a custom property is invisible to a host
    // stylesheet.
    color: 'var(--n-cell-ink, var(--neba-muted-fg))'
  };

  /* -- The footer ---------------------------------------------------------- */

  const number = React.useMemo(() => new Intl.NumberFormat(resolved.number), [resolved.number]);
  const showFooter = footer ?? paging === 'pages';

  const rangeText = fillMessage(messages.range, {
    start: number.format(total === 0 ? 0 : (paging === 'pages' ? bounds.start : 0) + 1),
    end: number.format(paging === 'pages' ? bounds.end : total),
    total: number.format(total)
  });

  const selectedText =
    selects && selectedKeys.size > 0
      ? fillMessage(messages.selected, { count: number.format(selectedKeys.size) })
      : '';

  const goToPage = (next: number) => {
    if (pageProp === undefined) {
      setUncontrolledPage(next);
    }

    onPageChange?.(next);
  };

  /** The first half of every row tick's name, drawn once at the end of the sheet. */
  const tickNameId = `${reactId}-tick`;
  const pressable = selects || onRowClick !== undefined;
  const handlesEdits = onCellEdit !== undefined;

  /**
   * Everything a row is drawn with that is the same for every row.
   *
   * One object, kept between renders until one of these changes, because it is
   * a prop of every row: a new one draws every row in the window again, and
   * that is exactly what a scroll or a moved active row should not do.
   */
  const look = React.useMemo<RowLook<Row>>(
    () => ({
      columns,
      reactId,
      selects,
      navigable,
      showTicks,
      pressable,
      virtualized,
      headRows,
      stripe: striped === false ? null : striped === 'odd' ? 0 : 1,
      hoverable,
      rowHeight,
      cellStyle,
      pinOffsets,
      pinsStart,
      filler,
      edits: handlesEdits,
      size,
      color,
      dateLocale: resolved.date,
      tickNameId,
      selectRowLabel: messages.selectRow
    }),
    [
      columns,
      reactId,
      selects,
      navigable,
      showTicks,
      pressable,
      virtualized,
      headRows,
      striped,
      hoverable,
      rowHeight,
      cellStyle,
      pinOffsets,
      pinsStart,
      filler,
      handlesEdits,
      size,
      color,
      resolved.date,
      tickNameId,
      messages.selectRow
    ]
  );

  /** What the rows do, assigned once the handlers below exist. */
  const rowActions = React.useRef<RowActions<Row> | null>(null);

  /**
   * One body row.
   *
   * A function rather than JSX inside the map, because the body is rendered
   * two ways: flat, and once per group. The second is what keeps a folded
   * group's heading on the screen — a heading drawn from the rows disappears
   * with them, and a group nobody can see is a group nobody can unfold.
   *
   * The `key` is `entry.key` and never `index`, and it is load-bearing rather
   * than a warning silenced: the index is the row's place in the *sorted,
   * filtered, paged* order, which is precisely what every one of those three
   * changes. Keyed by it, React matches whatever now sits at position 3 to the
   * `<tr>` that used to be there and rewrites the attributes in place instead
   * of moving the node — so anything the DOM owns rather than React stays
   * behind while its row moves away: the focus, the text selection, the scroll
   * of an overflowing cell, and the value of any uncontrolled input a `render`
   * put in one. `entry.key` is the caller's own `getRowKey`, which is already
   * what selection, the active row and the open editor are tracked by.
   */
  const bodyRow = (entry: RowEntry<Row>, index: number) => (
    <MemoDataTableRow
      key={entry.key}
      entry={entry}
      index={index}
      position={displayOffset + index}
      selected={selectedKeys.has(entry.key)}
      active={activeKey === entry.key}
      editing={editing?.key === entry.key ? editing.column : null}
      look={look}
      actions={rowActions}
      redraw={rawProps}
    />
  );

  /**
   * Which side of the heading under it a carried column will land on. Carried
   * forward it goes after its target, and back it goes before — the splice at
   * the end of the drag does exactly that — so the mark is on that edge.
   */
  const dropEdge = (target: string): 'start' | 'end' => {
    const keys = columns.map((column) => column.key);

    return movingKey !== null && keys.indexOf(movingKey) < keys.indexOf(target) ? 'end' : 'start';
  };

  /* -- Render -------------------------------------------------------------- */

  const heading = (column: DataTableColumn<Row>, index: number, rowSpan?: number) => {
    const canSort = column.sortable ?? sortable;
    const canResize = column.resizable ?? resizable;
    const canMove = reorderable && !column.pinned;
    const entry = sortFor(column.key);
    const order = entry ? sort.findIndex((item) => item.key === column.key) + 1 : 0;
    const align = column.headerAlign ?? column.align ?? 'start';
    const pinned = pinStyle(column, true);
    const hasHandle = canResize && index < columns.length - 1;
    // A heading is named from what is in it, and the separator and the sort
    // order in it have words of their own, so a heading with either is named
    // by its label alone — or every cell under it would be read out with
    // "Resize" or "sort 2" in its header.
    const labelId = hasHandle || order > 1 ? `${reactId}-head-${index}` : undefined;

    return (
      <th
        key={column.key}
        aria-labelledby={labelId}
        ref={(node) => {
          if (node) {
            headRefs.current.set(column.key, node);
          } else {
            headRefs.current.delete(column.key);
          }
        }}
        scope="col"
        rowSpan={rowSpan}
        // On the first key only. A grid with several sorted headings says
        // nothing about which one decides, and ARIA asks for one; the others
        // say their place in the order inside their button instead.
        aria-sort={
          entry && order === 1
            ? entry.direction === 'asc'
              ? 'ascending'
              : 'descending'
            : undefined
        }
        data-column={column.key}
        data-dragging={movingKey === column.key || undefined}
        className={cx(
          'relative font-semibold select-none',
          stickyHeader ? 'sticky z-20 [backdrop-filter:var(--neba-blur)]' : '',
          canMove ? (movingKey === column.key ? 'cursor-grabbing' : 'cursor-grab') : '',
          // Inset: the table's scroll box would cut an outset ring off.
          canMove && !canSort ? insetRingClasses : '',
          dropKey === column.key ? dropMarkerClasses[dropEdge(column.key)] : ''
        )}
        style={{
          ...headCellStyle,
          ...pinned,
          // The heading being carried takes the wash a dragged Sidebar or Panes
          // handle takes, laid over its own opaque ground so a sticky heading
          // stays opaque. It was `opacity`, which the design language keeps off
          // every state because it also fades the text that says what it is.
          // A pinned heading never moves, so the two never meet.
          backgroundImage:
            movingKey === column.key
              ? 'linear-gradient(var(--n-soft), var(--n-soft))'
              : pinned.backgroundImage,
          top: stickyHeader ? (rowSpan === 2 || !hasGroups ? 0 : headerHeight) : undefined,
          textAlign: align,
          // A sorted column is written in the accent, and through the same inline
          // slot rather than a class beside it. A `text-*` here would lose to the
          // host's `th` rule, and a sorted column that looks exactly like an
          // unsorted one is the mark of the sort gone.
          color: entry ? 'var(--n-cell-ink, var(--n-accent))' : headCellStyle.color
        }}
        // A heading with no sort button has nothing else to hold the focus, so
        // one that moves takes it itself; the keys bubble here from the button.
        tabIndex={canMove && !canSort ? 0 : undefined}
        aria-keyshortcuts={canMove && !canSort ? MOVE_SHORTCUTS : undefined}
        onPointerDown={canMove ? (event) => startReorder(column.key, event) : undefined}
        onKeyDown={canMove ? (event) => moveColumnByKey(column.key, event) : undefined}
      >
        {canSort ? (
          <button
            type="button"
            aria-keyshortcuts={canMove ? MOVE_SHORTCUTS : undefined}
            className={cx(
              sortButtonClasses,
              align === 'end'
                ? 'justify-end'
                : align === 'center'
                  ? 'justify-center'
                  : 'justify-start'
            )}
            onClick={(event) => applySort(column.key, event.shiftKey)}
          >
            <span id={labelId} className="min-w-0 truncate">
              {column.label ?? column.key}
            </span>

            {/*
              Turned, not moved — the one allowance the no-transform rule makes.

              The box is always there and the arrow inside it is not always
              painted, which is what keeps a heading from jumping sideways the
              moment it is pointed at. Unpainted means `text-transparent`, a
              colour: the state is carried on the colour axis like every other
              one in the library, and not on `opacity`. Unsorted, it points the
              way the next press will sort — which is how a reader finds out
              that a column sorts at all.

              Going back to `text-inherit` rather than to a colour of its own is
              what keeps the arrow the same colour as the label it belongs to,
              and it wins over the `text-transparent` beside it on specificity
              rather than on the order the two happen to be generated in.
            */}
            <span
              aria-hidden="true"
              className={cx(
                'flex items-center',
                entry?.direction === 'desc' ? 'rotate-0' : 'rotate-180',
                entry
                  ? ''
                  : 'text-transparent group-hover/sort:text-inherit group-focus-visible/sort:text-inherit'
              )}
            >
              <ChevronIcon />
            </span>

            {order > 1 ? (
              <>
                <span aria-hidden="true" className="text-[0.85em] tabular-nums">
                  {order}
                </span>
                {/* The space is what keeps the label and this from being
                    read as one word; the number between them is hidden. */}
                <span className={srOnlyClasses}>
                  {' '}
                  {fillMessage(
                    entry?.direction === 'desc' ? messages.sortDescending : messages.sortAscending,
                    { order: number.format(order) }
                  )}
                </span>
              </>
            ) : null}
          </button>
        ) : (
          <span id={labelId} className="block truncate">
            {column.label ?? column.key}
          </span>
        )}

        {hasHandle ? (
          <span
            role="separator"
            aria-orientation="vertical"
            aria-label={fillMessage(messages.resizeColumn, {
              column: typeof column.label === 'string' ? column.label : column.key
            })}
            aria-valuenow={widths[column.key] ?? column.width}
            aria-valuemin={widthFloor(column.key)}
            tabIndex={0}
            className={resizeHandleClasses}
            onFocus={(event) => {
              // A column nobody has sized has no width until the browser lays
              // it out, and a separator the keyboard moves has to say one.
              const cell = headRefs.current.get(column.key);

              if (cell && !event.currentTarget.hasAttribute('aria-valuenow')) {
                event.currentTarget.setAttribute('aria-valuenow', String(cell.offsetWidth));
              }
            }}
            onPointerDown={(event) => startResize(column.key, event)}
            onDoubleClick={() => resetWidth(column.key)}
            onKeyDown={(event) => nudgeWidth(column.key, event)}
          />
        ) : null}
      </th>
    );
  };

  /* -- Groups -------------------------------------------------------------- */

  /**
   * The row that stands over a group.
   *
   * A cell per column rather than one cell spanning them all, because the whole
   * point of `aggregate` is that a group's number sits in the same column as
   * the numbers it is a total of. The label goes in the first cell; every
   * column that has an aggregate draws it in its own; the rest are empty.
   */
  const groupHeading = (label: string, rows: RowEntry<Row>[]) => {
    const folded = collapsedGroups.has(label);
    const foldable = collapsibleGroups;
    const plain = rows.map((entry) => entry.row);

    const toggle = () =>
      setCollapsedGroups((current) => {
        const next = new Set(current);

        if (next.has(label)) {
          next.delete(label);
        } else {
          next.add(label);
        }
        return next;
      });

    const heading = (
      <span className="flex min-w-0 items-center gap-1.5">
        {foldable ? (
          <span
            aria-hidden="true"
            className={cx(
              'flex items-center text-(--neba-muted-fg)',
              '[transition:rotate_var(--neba-duration)_var(--neba-ease)]',
              folded ? '-rotate-90 rtl:rotate-90' : ''
            )}
          >
            <ChevronIcon />
          </span>
        ) : null}
        <span className="truncate font-semibold">{label === '' ? messages.noGroup : label}</span>
        <span className="shrink-0 text-(--neba-muted-fg) tabular-nums">
          {number.format(rows.length)}
        </span>
      </span>
    );

    return (
      <tr
        data-neba-group={label}
        // The wash through the row's slot, so a pinned cell lays it over its
        // own ground as it lays a row's tint.
        style={
          {
            height: `${rowHeight}px`,
            '--n-row': 'var(--n-soft)',
            backgroundColor: 'var(--n-row)'
          } as React.CSSProperties
        }
      >
        {showTicks ? <td style={{ ...cellStyle, padding: 0, ...tickPinStyle(false) }} /> : null}

        {columns.map((column, index) => (
          <td
            key={column.key}
            colSpan={1}
            style={{
              ...cellStyle,
              ...pinStyle(column, false),
              textAlign: index === 0 ? 'start' : (column.align ?? 'start')
            }}
          >
            {index === 0 ? (
              foldable ? (
                <button
                  type="button"
                  aria-expanded={!folded}
                  // No `[outline:none]` beside the ring: the house transition
                  // declares it at rest for the colour to travel from, and two
                  // `outline` shorthands of equal specificity are decided by the
                  // order Tailwind generated them in rather than by intent.
                  className={`flex w-full min-w-0 items-center text-start ${transitionClasses} focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:[outline-offset:-2px]`}
                  onClick={toggle}
                >
                  {heading}
                </button>
              ) : (
                heading
              )
            ) : column.aggregate ? (
              <span className="tabular-nums">{column.aggregate(plain)}</span>
            ) : null}
          </td>
        ))}

        {filler ? <td aria-hidden="true" style={{ ...cellStyle, padding: 0 }} /> : null}
      </tr>
    );
  };

  /* -- Editing ------------------------------------------------------------- */

  const [editing, setEditing] = React.useState<{ key: string; column: string } | null>(null);
  /**
   * Whether the open editor has already been answered by a key. Enter and Escape
   * hand the focus back to the table, and the blur that causes must not commit
   * a second time — or at all, after an Escape.
   */
  const editorSettled = React.useRef(false);

  function openEditor(rowKey: string, columnKey: string) {
    editorSettled.current = false;
    setEditing({ key: rowKey, column: columnKey });
  }

  const canEdit = (column: DataTableColumn<Row>, row: Row) =>
    cellEditable(column, row, onCellEdit !== undefined);

  /**
   * Hands what an open cell editor holds to `onCellEdit`, when it holds a
   * change.
   *
   * Blur commits and `Escape` cancels, which is the arrangement a spreadsheet
   * taught everybody. `Enter` commits too, and does not submit anything: the
   * key never reaches a form, because a table inside one would otherwise
   * submit it every time a cell was finished.
   */
  const commitEdit = (entry: RowEntry<Row>, column: DataTableColumn<Row>, raw: string) => {
    setEditing(null);
    const initial = cellValue(column, entry.row);
    const next = column.editType === 'number' ? Number(raw) : raw;

    // An emptied number field holds no number, the way a `NaN` does — and
    // `Number('')` is `0`, which would write a zero nobody typed.
    if (column.editType === 'number' && (raw.trim() === '' || Number.isNaN(next as number))) {
      return;
    }
    if (String(next) !== String(initial ?? '')) {
      onCellEdit?.(entry.row, column, next);
    }
  };

  const editorKeyDown = (
    entry: RowEntry<Row>,
    column: DataTableColumn<Row>,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') {
      return;
    }

    event.stopPropagation();
    editorSettled.current = true;

    if (event.key === 'Enter') {
      event.preventDefault();
      commitEdit(entry, column, event.currentTarget.value);
    } else {
      setEditing(null);
    }

    // The editor held the focus and is about to go; the table takes it
    // back, so the arrows carry on from the row that was edited.
    tableRef.current?.focus({ preventScroll: true });
  };

  // Everything a row does, for it to read when it happens. Assigned on every
  // render and never read during one, as `latest` is.
  // eslint-disable-next-line react-hooks/refs
  rowActions.current = {
    pointerDown: handleRowPointerDown,
    click: (entry, position, event) => {
      if ((event.target as HTMLElement).closest(OWN_CONTROLS)) {
        return;
      }

      if (touchedKey.current === entry.key) {
        touchedKey.current = null;
        tableRef.current?.focus({ preventScroll: true });
        setActiveKey(entry.key);
        selectOnly(entry.key);
      }
      onRowClick?.(entry.row, position, event);
    },
    doubleClick: (entry, position, event) => {
      if (!(event.target as HTMLElement).closest(OWN_CONTROLS)) {
        onRowActivate?.(entry.row, position);
      }
    },
    tick: (key) => {
      if (multiple) {
        toggleKey(key);
      } else {
        selectOnly(key);
      }
    },
    openEditor,
    editorBlur: (entry, column, raw) => {
      if (!editorSettled.current) {
        commitEdit(entry, column, raw);
      }
    },
    editorKeyDown
  };

  const selectAllTick = multiple ? (
    tickBox(
      <Checkbox
        size={size}
        color={color}
        checked={allChosen}
        indeterminate={chosenHere > 0 && !allChosen}
        aria-label={messages.selectAll}
        onCheckedChange={toggleAll}
      />
    )
  ) : (
    // A single choice has nothing to tick for every row, and the column
    // still needs a name: an empty heading is a column a screen reader
    // calls nothing.
    <span className={srOnlyClasses}>{messages.selectRow}</span>
  );

  /** The filler's cells: no content, no rule of their own, just the slack. */
  const fillerHead = filler ? (
    <th
      aria-hidden="true"
      className={cx(stickyHeader ? 'sticky top-0 z-20 [backdrop-filter:var(--neba-blur)]' : '')}
      style={{ ...headCellStyle, padding: 0 }}
    />
  ) : null;

  return (
    <Box
      variant={variant}
      size={size}
      color={color}
      density={density}
      elevation={elevation}
      padded={false}
      className={cx(
        'flex flex-col overflow-hidden',
        // The table's own focus, and a cell editor's, which draws no ring of its
        // own. Not any focus inside the sheet: the search field and the footer's
        // controls ring themselves, and a second ring around the whole table
        // said the table had the focus when it did not. Every table that takes
        // the focus rings, not only one that selects: a table whose rows open
        // or whose cells edit showed nothing until an arrow key marked a row.
        navigable
          ? 'has-[table:focus-visible,[data-neba-editor]:focus-visible]:[outline:2px_solid_var(--n-ring)] has-[table:focus-visible,[data-neba-editor]:focus-visible]:outline-offset-2'
          : '',
        className
      )}
      style={{ ...stripeSlot, ...style } as React.CSSProperties}
      {...boxProps}
    >
      {searchable || exportable || hasContent(toolbar) ? (
        <div
          className="flex items-center gap-2"
          style={{ padding: `${padX} ${padX}`, borderBottom: '1px solid var(--n-line)' }}
        >
          {searchable ? (
            <TextField
              size={size}
              color={color}
              density={density}
              variant="outline"
              type="search"
              className="w-full max-w-64"
              startIcon={<SearchIcon />}
              placeholder={searchPlaceholder ?? messages.search}
              aria-label={searchPlaceholder ?? messages.search}
              value={searchProp ?? uncontrolledSearch}
              onChange={(event) => {
                const next = event.target.value;

                if (searchProp === undefined) {
                  setUncontrolledSearch(next);
                }

                // A query that cuts the table to three pages has to take the
                // reader with it, or page 14 answers a search with nothing.
                // Only from another page, and only where there are pages: an
                // owner heard `onPageChange(1)` on every keystroke.
                if (paging === 'pages' && (pageProp ?? uncontrolledPage) !== 1) {
                  goToPage(1);
                }
                onSearchChange?.(next);
              }}
            />
          ) : null}

          {exportable || hasContent(toolbar) ? (
            <div className="ms-auto flex items-center gap-2">
              {toolbar}
              {exportable ? (
                <Button
                  size={size}
                  color={color}
                  density={density}
                  variant="outline"
                  onClick={exportCsv}
                >
                  {messages.exportCsv}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* `flex-auto`, never `flex-1`. Tailwind's `flex-1` is `flex: 1 1 0%`, and
          a `flex-basis` of zero is what decides an item's main size — the
          `height` written beside it would be ignored, which on this component
          means the one prop that turns virtual scrolling on does nothing.
          `flex: 1 1 auto` takes its base size from that height and still grows
          into a taller sheet when there is one. */}
      <div
        ref={viewportRef}
        className="min-h-0 flex-auto overflow-auto overscroll-contain"
        style={{ height: toLength(height), maxHeight: toLength(maxHeight) }}
        onScroll={handleScroll}
      >
        <table
          ref={tableRef}
          role={navigable ? 'grid' : undefined}
          aria-label={label}
          aria-multiselectable={multiple || undefined}
          aria-rowcount={virtualized ? paged.length + headRows : undefined}
          // `aria-activedescendant` is the body's to write: see `DataTableBody`.
          tabIndex={navigable ? 0 : undefined}
          className={cx(
            'w-full text-start [outline:none]',
            controlTextLeadingClasses[size],
            'text-(--neba-fg)',
            selects ? 'select-none' : ''
          )}
          style={{
            tableLayout: 'fixed',
            borderCollapse: 'separate',
            borderSpacing: 0,
            minWidth: `${minTableWidth}px`
          }}
          onKeyDown={handleKeyDown}
        >
          {caption ? (
            <caption
              className={cx(metaTextClasses[size], 'text-(--neba-muted-fg)')}
              style={{ padding: `0.5rem ${padX}`, textAlign: 'start' }}
            >
              {caption}
            </caption>
          ) : null}

          {/* Widths belong on a `<col>`: a width on a `<th>` is a width the
              browser renegotiates against every row under it. */}
          <colgroup>
            {showTicks ? <col style={{ width: `${tickWidth}px` }} /> : null}
            {columns.map((column) => {
              const width = explicitWidth(column);

              return (
                <col
                  key={column.key}
                  style={width === undefined ? undefined : { width: `${width}px` }}
                />
              );
            })}
            {filler ? <col /> : null}
          </colgroup>

          <thead>
            {hasGroups ? (
              <tr
                aria-rowindex={virtualized ? 1 : undefined}
                style={{ height: `${headerHeight}px` }}
              >
                {showTicks ? (
                  <th
                    scope="col"
                    rowSpan={2}
                    className={cx(
                      stickyHeader ? 'sticky top-0 z-20 [backdrop-filter:var(--neba-blur)]' : ''
                    )}
                    style={{
                      ...headCellStyle,
                      padding: 0,
                      overflow: 'visible',
                      ...tickPinStyle(true)
                    }}
                  >
                    {selectAllTick}
                  </th>
                ) : null}

                {groupRuns.map((run) =>
                  run.label === undefined ? (
                    // A column outside every group spans both rows rather than
                    // sitting under an empty band, so its heading stays on the
                    // same line as the ones that are grouped.
                    heading(columns[run.from], run.from, 2)
                  ) : (
                    <th
                      key={`group-${run.from}`}
                      scope="colgroup"
                      colSpan={run.span}
                      className={cx(
                        'font-semibold select-none',
                        stickyHeader ? 'sticky top-0 z-20 [backdrop-filter:var(--neba-blur)]' : ''
                      )}
                      style={{ ...headCellStyle, textAlign: 'center' }}
                    >
                      {run.label}
                    </th>
                  )
                )}

                {filler ? React.cloneElement(fillerHead!, { rowSpan: 2 }) : null}
              </tr>
            ) : null}

            <tr
              aria-rowindex={virtualized ? headRows : undefined}
              style={{ height: `${headerHeight}px` }}
            >
              {showTicks && !hasGroups ? (
                <th
                  scope="col"
                  className={cx(
                    stickyHeader ? 'sticky top-0 z-20 [backdrop-filter:var(--neba-blur)]' : ''
                  )}
                  style={{
                    ...headCellStyle,
                    padding: 0,
                    overflow: 'visible',
                    ...tickPinStyle(true)
                  }}
                >
                  {selectAllTick}
                </th>
              ) : null}

              {columns.map((column, index) =>
                hasGroups && column.group === undefined ? null : heading(column, index)
              )}

              {filler && !hasGroups ? fillerHead : null}
            </tr>
          </thead>

          <tbody ref={bodyRef}>
            <DataTableBody
              paged={paged}
              pageIndex={pageIndex}
              instead={
                // A grouped table with every group folded has no rows to show
                // and still has its headings, which are the way to open one.
                paged.length === 0 && (!groups || groups.order.length === 0) ? (
                  <tr>
                    <td
                      colSpan={columnCount}
                      style={{
                        padding: `2rem ${padX}`,
                        textAlign: 'center',
                        color: 'var(--n-cell-ink, var(--neba-muted-fg))'
                      }}
                    >
                      {empty ?? messages.empty}
                    </td>
                  </tr>
                ) : groups ? (
                  groups.order.map((label) => {
                    const all = groups.byLabel.get(label) ?? [];
                    const onPage = all.filter((entry) => pageIndex.has(entry.key));

                    // An open group whose rows are all on other pages has
                    // nothing to head here. A folded one has no rows on any
                    // page, so it stays on every page — or it could not be
                    // opened again.
                    if (onPage.length === 0 && !collapsedGroups.has(label)) {
                      return null;
                    }

                    return (
                      <React.Fragment key={label || '\u0000'}>
                        {groupHeading(label, all)}
                        {onPage.map((entry) => bodyRow(entry, pageIndex.get(entry.key) ?? 0))}
                      </React.Fragment>
                    );
                  })
                ) : null
              }
              virtualized={virtualized}
              rowHeight={rowHeight}
              overscan={overscan}
              viewportHeight={viewportHeight}
              scrollSinkRef={scrollSinkRef}
              tableRef={tableRef}
              columnCount={columnCount}
              editingKey={editing?.key ?? null}
              activeKey={navigable ? activeKey : null}
              reactId={reactId}
              row={bodyRow}
            />
          </tbody>
        </table>
      </div>

      {showFooter ? (
        <div
          className={cx('flex flex-wrap items-center gap-3', metaTextClasses[size])}
          style={{ padding: `0.375rem ${padX}`, borderTop: '1px solid var(--n-line)' }}
        >
          {/* One status around both counts, drawn whether or not anything is
              chosen: a live region that arrives with its text is one a
              screen reader never reads, and these two are what say that a
              search found fewer rows or that a press chose some. */}
          <span role="status" className="flex flex-wrap items-center gap-3">
            <span className="text-(--neba-muted-fg) tabular-nums">{rangeText}</span>

            {selectedText ? (
              <span className="text-(--n-accent) tabular-nums">{selectedText}</span>
            ) : null}
          </span>

          <div className="ms-auto flex items-center gap-2">
            {paging === 'pages' && pageSizeOptions.length > 0 ? (
              // The label is the Select's own rather than a `<span>` beside
              // it: Base UI's Field is what wires a label to a trigger that is
              // a button rather than an input, and a sentence sitting next to
              // a control is not attached to it. The Select is fetched by the
              // first table that pages; see `RowsPerPage`.
              <RowsPerPage
                size={size}
                color={color}
                density={density}
                label={messages.rowsPerPage}
                options={pageSizeOptions}
                value={pageSize}
                onChange={(next) => {
                  if (pageSizeProp === undefined) {
                    setUncontrolledPageSize(next);
                  }

                  // The reader is somewhere in the data, not on a page
                  // number: showing twice as many rows should not move them
                  // twice as far down the table.
                  goToPage(Math.floor(bounds.start / next) + 1);
                  onPageSizeChange?.(next);
                }}
              />
            ) : null}

            {paging === 'pages' ? (
              <Pagination
                size={size}
                color={color}
                locale={locale}
                count={bounds.pages}
                page={bounds.page}
                siblingCount={0}
                getPageHref={getPageHref}
                onPageChange={goToPage}
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {/* The same two counts with no footer to draw them. A live region
          speaks only when its text changes, so this says nothing until a
          search or a selection changes a number — and then it is the only
          thing that does, whether or not every row is in the document. */}
      {showFooter ? null : (
        <span role="status" className={srOnlyClasses}>
          {rangeText}
          {selectedText ? ` ${selectedText}` : null}
        </span>
      )}

      {/* The first half of every row tick's name. Hidden and still read: a
          name taken by reference is read whatever the reference looks like. */}
      {showTicks ? (
        <span id={tickNameId} hidden>
          {messages.selectRow}
        </span>
      ) : null}
    </Box>
  );
}
