'use client';

import * as React from 'react';
import { boxPaddingXClasses, boxPaddingYClasses } from '../box/Box.js';
import { beginPointerDrag, drawnScale } from '../../internal/drag.js';
import { useMergedRef } from '../../internal/refs.js';
import { layoutMessages, useMessages } from '../../internal/i18n.js';
import {
  drawerChunk,
  drawerSide,
  expandedOnlyClasses,
  PageLayoutContext,
  SidebarSideContext,
  useCollapsed
} from '../../internal/page-layout.js';
import type { PageLayoutCollapse, SidebarSide } from '../../internal/page-layout.js';
import {
  cx,
  dragPressClasses,
  surfaceClasses,
  surfaceSlots,
  toLength,
  toPixels,
  transitionClasses
} from '../../internal/styles.js';
import type { NebaColor, NebaDensity, NebaElevation, NebaSize, NebaVariant } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

/** What a bundler replaces, for the development-only warning below. */
declare const process: { env: { NODE_ENV?: string } };

export type { SidebarSide } from '../../internal/page-layout.js';

export interface SidebarProps extends Omit<
  React.ComponentPropsWithoutRef<'aside'>,
  'color' | 'title'
> {
  /**
   * Which end of the band it takes. Logical rather than physical — `start` is
   * the left of an English page and the right of an Arabic one — because a
   * navigation rail is beside the text it belongs to in every writing
   * direction.
   *
   * Inside a [PageLayout] this is already decided by which slot the sidebar was
   * handed to, and setting it again is only a way of disagreeing with the
   * layout.
   * @default 'start'
   */
  side?: SidebarSide;
  /**
   * How wide the column is — a number in pixels or any CSS length. Left out, it
   * is the width `size` implies.
   *
   * With `resizable` it is only the width the sidebar *starts* at: dragging
   * writes over it, and the caller hears about it through `onResize`.
   */
  width?: number | string;
  /** How narrow it may be dragged. @default 160 */
  minWidth?: number | string;
  /** And how wide. @default 480 */
  maxWidth?: number | string;
  /**
   * Lets the reader drag the inner edge to change the column's width.
   *
   * Off by default. A sidebar that can be resized is a sidebar whose width is
   * the reader's to remember, which means a caller who turns this on usually
   * also wants to store what `onResizeEnd` reports.
   * @default false
   */
  resizable?: boolean;
  /** Fires with the width in pixels while the edge is being dragged. */
  onResize?: (width: number) => void;
  /** Fires once, with the same number, when it is let go. */
  onResizeEnd?: (width: number) => void;
  /**
   * The window width below which the sidebar stops being a column and becomes a
   * drawer that is opened — with a [SidebarTrigger] somewhere on the page as
   * the way to open it. `none` keeps it a column at every width.
   *
   * Defaults to the [PageLayout]'s own `collapseBelow`, and to `none` outside
   * one: a sidebar that collapsed with nothing on the page able to bring it
   * back would be a sidebar the reader has lost.
   */
  collapseBelow?: PageLayoutCollapse;
  /**
   * Whether the drawer is open. Only meaningful once the sidebar has collapsed;
   * a column is not opened, it is there.
   *
   * Inside a [PageLayout] the layout owns this — it is what a SidebarTrigger
   * anywhere on the page talks to — so control it there rather than here.
   * `onOpenChange` still fires either way.
   */
  open?: boolean;
  /** Which state it starts in, for an uncontrolled standalone sidebar. @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Keeps the drawer's contents in the DOM while it is closed, once the sidebar
   * has collapsed into one. A column is always there and this changes nothing
   * about it.
   *
   * The server sends the column, so a crawler that does not run scripts reads
   * the links either way. One that does run them, at a phone's width, sees the
   * sidebar become a closed drawer — and a closed drawer that is not in the DOM
   * takes every link in the navigation with it. Turn this on where those links
   * are how the site is found.
   * @default false
   */
  keepMounted?: boolean;
  /**
   * Whether the column holds its place while the page scrolls past it.
   *
   * On inside a PageLayout, where it costs nothing when it is not needed: with
   * the page scrolling it becomes a `sticky` column as tall as what is left of
   * the window under the header, and with only the content scrolling it is
   * already as tall as the layout and this changes nothing. Off outside one,
   * where a column the height of the window would reach past the box it was put
   * in and leave its last items out of reach.
   * @default true inside a PageLayout, false outside one
   */
  sticky?: boolean;
  /**
   * The heading, drawn only while the sidebar is a drawer. A column has the
   * page around it to say what it is; a panel that has covered the page does
   * not.
   */
  title?: React.ReactNode;
  /**
   * Weight of the sheet, said the way a *container* says it: the panel is never
   * dyed, because what is on it arrives with colours of its own.
   * @default 'outline'
   */
  variant?: NebaVariant;
  /** The panel's scale — its default width and the air around its content. @default 'md' */
  size?: NebaSize;
  /** @default 'primary' */
  color?: NebaColor;
  /** @default 'default' */
  density?: NebaDensity;
  /** Drop shadow depth. `0` (the default) is flat. @default 0 */
  elevation?: NebaElevation;
  /**
   * Draws a hairline down the inner edge — the one facing the content. The
   * outer edge is against the window, where there is nothing on the other side
   * to be separated from.
   * @default true
   */
  divider?: boolean;
  /** The gutter and the air above and below the content. @default true */
  padded?: boolean;
  /**
   * The name the region is announced by. Every `<aside>` on a page should have
   * one, and a page with two sidebars *must*, or a screen reader offers two
   * regions called "complementary".
   *
   * Defaults to the `locale`'s word for "Sidebar".
   */
  label?: string;
  /**
   * Which language the sidebar's own words are in — a BCP 47 tag such as `ko`,
   * `pt-BR` or `zh-Hant`. Unsupported tags fall back to English. Inherited from
   * the [PageLayout] when there is one.
   */
  locale?: string;
  /** Everything in it: a nav, a filter panel, a table of contents. */
  children?: React.ReactNode;
}

/**
 * The default width, as raw lengths rather than as `w-*` classes.
 *
 * A width that can be dragged has to live in a custom property, because a drag
 * writes a number that no class name could have been generated for — the same
 * split `paddingXValues` makes for a table cell, and for the same reason.
 *
 * `md` is 16rem, which is what a navigation rail has been since sidebars had
 * names: wide enough for two words and an icon, narrow enough that the article
 * beside it still holds a readable measure on a 13" screen.
 */
const widthValues: Record<NebaSize, string> = {
  xs: '11rem',
  sm: '13rem',
  md: '16rem',
  lg: '18rem',
  xl: '21rem'
};

/** The three weights, said the way a *container* says them, exactly as on Header. */
const variantClasses: Record<NebaVariant, string> = {
  solid:
    surfaceClasses +
    ' text-(--neba-fg) bg-(--n-panel-press) ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-solid)]',
  outline:
    surfaceClasses +
    ' text-(--neba-fg) bg-(--n-panel) ' +
    '[box-shadow:var(--n-elev),var(--neba-plate-glass)]',
  text: 'text-(--neba-fg) bg-transparent'
};

/** How far one arrow key press moves the edge. The same step Panes uses. */
const KEYBOARD_STEP = 16;

/**
 * The drawer, behind the chunk `drawerChunk` fetches. A closed overlay Drawer
 * draws nothing, so the empty fallback is the same page until the chunk lands;
 * an open one waits for it, and the open state it is handed is the sidebar's,
 * so a press that came first is not lost.
 */
const SidebarDrawer = React.lazy(() => drawerChunk.load());

/**
 * A column beside the page's content, and a drawer once the window is too
 * narrow to hold one.
 *
 * Two presentations of one panel, exactly as [Drawer] is: above `collapseBelow`
 * it is an `<aside>` in the layout that the content is laid out around, and
 * below it the same children are a drawer over a scrim with a focus trap, an
 * Escape and a way back to the trigger. They are one component because they are
 * one thing — a caller should not have to swap components at a breakpoint — and
 * because the children only exist once either way, so nothing inside is
 * rendered twice into the document for a screen reader to read twice.
 *
 * Which of the two is showing is a media query, and it is answered in CSS for
 * the first paint and in JavaScript from then on. That split is deliberate: the
 * markup a server sends is the column, so a narrow screen would draw a full
 * width sidebar and throw it away a moment later — the class that hides it
 * below the breakpoint is what stops that, and `matchMedia` is what decides,
 * once there is a window to ask, that the drawer should exist at all.
 *
 * A real `<aside>`, which is the `complementary` landmark: the region a screen
 * reader offers as "related to the page but not the page", and what a search
 * engine reads as navigation chrome rather than as the article.
 */
export const Sidebar = React.forwardRef<HTMLElement, SidebarProps>(function Sidebar(rawProps, ref) {
  // Read before the provider's defaults: the layout's own `locale` is nearer
  // than a provider's, so it is the one a sidebar inside it takes.
  const layout = React.useContext(PageLayoutContext);
  const {
    side: sideProp,
    width: widthProp,
    minWidth = 160,
    maxWidth = 480,
    resizable = false,
    onResize,
    onResizeEnd,
    collapseBelow: collapseBelowProp,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    keepMounted = false,
    sticky: stickyProp,
    title,
    variant = 'outline',
    size = 'md',
    color = 'primary',
    density = 'default',
    elevation = 0,
    divider = true,
    padded = true,
    label,
    locale: localeProp,
    className,
    style,
    children,
    ...props
  } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale'], {
    locale: layout.locale
  });

  const slotSide = React.useContext(SidebarSideContext);
  const side = sideProp ?? slotSide ?? 'start';
  const locale = localeProp ?? layout.locale;
  const messages = useMessages(layoutMessages, locale);

  const collapseBelow = collapseBelowProp ?? (layout.present ? layout.collapseBelow : 'none');
  const collapsed = useCollapsed(collapseBelow);
  const sticky = stickyProp ?? layout.present;

  // A SidebarTrigger follows the layout's `collapseBelow`, so a Sidebar told a
  // wider one of its own is a drawer with no way to open it between the two.
  React.useEffect(() => {
    if (
      process.env.NODE_ENV === 'production' ||
      !layout.present ||
      collapseBelowProp === undefined ||
      collapseBelowProp === layout.collapseBelow
    ) {
      return;
    }

    console.warn(
      `Neba: a Sidebar collapses below "${collapseBelowProp}" and its PageLayout below "${layout.collapseBelow}". A SidebarTrigger follows the layout, so between the two widths the drawer has nothing to open it. Set collapseBelow on the PageLayout instead.`
    );
  }, [layout.present, layout.collapseBelow, collapseBelowProp]);

  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : layout.present ? layout.open[side] : ownOpen;

  const changeOpen = (next: boolean) => {
    if (!controlled) {
      if (layout.present) layout.setOpen(side, next);
      else setOwnOpen(next);
    }

    onOpenChange?.(next);
  };

  /*
   * An open drawer's `true` means nothing once the column is back, and kept, it
   * reopened a modal drawer on its own the next time the window narrowed — a
   * tablet turned to landscape and back had its focus trapped in a drawer
   * nobody asked for. So the drawer is closed as the column returns. The newest
   * `open` and `changeOpen` are read through refs, so the effect answers only to
   * `collapsed` changing.
   */
  const openRef = React.useRef(open);
  const changeOpenRef = React.useRef(changeOpen);
  const wasCollapsed = React.useRef(collapsed);

  React.useEffect(() => {
    openRef.current = open;
    changeOpenRef.current = changeOpen;
  });

  React.useEffect(() => {
    if (wasCollapsed.current && !collapsed && openRef.current) {
      changeOpenRef.current(false);
    }

    wasCollapsed.current = collapsed;
  }, [collapsed]);

  // A sidebar that has collapsed is a drawer somebody is about to open, so the
  // drawer's chunk is fetched now rather than at the press. A failure here is
  // tried again when the drawer renders, which is when it is needed.
  React.useEffect(() => {
    if (collapsed) drawerChunk.load().catch(() => {});
  }, [collapsed]);

  // `open` is not read, and it is in the list on purpose: the side is read off
  // the document's direction, which a provider may set after the first render,
  // and asking again as the drawer opens is what puts it on the right edge.
  const edge = React.useMemo(
    () => (collapsed ? drawerSide(side) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [collapsed, side, open]
  );

  const width = toLength(widthProp) ?? widthValues[size];

  const rootRef = React.useRef<HTMLElement | null>(null);
  const setRootRef = useMergedRef(rootRef, ref);

  /**
   * A drag writes the width straight onto the element rather than into state.
   *
   * Nothing in the tree depends on the number except one CSS declaration, and a
   * `setState` per pointer move would re-render every row in the sidebar to
   * change it. The caller still hears every step through `onResize`.
   */
  const teardownRef = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => teardownRef.current?.(), []);

  const handleRef = React.useRef<HTMLDivElement | null>(null);

  /**
   * One of the two bounds, in pixels. A bare number is already pixels here — a
   * sidebar's width is an absolute thing, unlike a pane's share of a split. A
   * percentage is a percentage of the window, which is what the sidebar is
   * ultimately competing with the page for.
   */
  const bound = (node: HTMLElement, value: number | string | undefined, fallback: number) => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'number') return value;

    return (
      toPixels(value, {
        percentOf: typeof window === 'undefined' ? 0 : window.innerWidth,
        relativeTo: node
      }) ?? fallback
    );
  };

  /**
   * What the handle says about the width, which a focusable separator has to:
   * where it is and how far it can go. Written onto the element for the reason
   * the width is — nothing else in the tree reads the number.
   */
  const describeWidth = (node: HTMLElement, pixels: number) => {
    const handle = handleRef.current;
    if (!handle) return;

    handle.setAttribute('aria-valuenow', String(Math.round(pixels)));
    handle.setAttribute('aria-valuemin', String(Math.round(bound(node, minWidth, 160))));
    handle.setAttribute('aria-valuemax', String(Math.round(bound(node, maxWidth, 480))));
  };

  React.useEffect(() => {
    const node = rootRef.current;
    if (!resizable || !node) return;

    describeWidth(node, node.offsetWidth);
    // The bounds and the width as given; a drag describes itself as it goes.
    // `collapsed` too: a column that comes back from being a drawer is a new
    // handle, and one first mounted as a drawer had no handle to describe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resizable, minWidth, maxWidth, width, collapsed]);

  const applyWidth = (pixels: number) => {
    const node = rootRef.current;
    if (!node) return pixels;

    const sized = Math.min(
      bound(node, maxWidth, 480),
      Math.max(bound(node, minWidth, 160), Math.round(pixels))
    );

    node.style.setProperty('--n-sidebar-w', `${sized}px`);
    describeWidth(node, sized);

    return sized;
  };

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const node = rootRef.current;
    if (!node || event.button !== 0) return;

    const handle = event.currentTarget;
    const origin = event.clientX;
    // Its layout width, which is what `--n-sidebar-w` sets, and the scale it is
    // drawn at, which is what a pointer delta has to be divided by.
    const start = node.offsetWidth;
    const scale = drawnScale(node).x;
    // Positive is always "wider", so a drag under RTL — where the start edge is
    // on the right — moves the edge the way the pointer went rather than the
    // way the axis is numbered.
    const rtl = getComputedStyle(node).direction === 'rtl';
    const outwards = (side === 'start') === rtl ? -1 : 1;

    let latest = start;

    teardownRef.current = beginPointerDrag({
      target: handle,
      pointerId: event.pointerId,
      onMove: (moveEvent) => {
        latest = applyWidth(start + ((moveEvent.clientX - origin) / scale) * outwards);
        onResize?.(latest);
      },
      onEnd: () => {
        teardownRef.current = null;
        onResizeEnd?.(latest);
      }
    });
  };

  const nudge = (pixels: number) => {
    const node = rootRef.current;
    if (!node) return;

    const next = applyWidth(node.offsetWidth + pixels);
    onResize?.(next);
    // A key press is a whole gesture on its own — there is no "let go" to wait
    // for, so the settled callback fires with it.
    onResizeEnd?.(next);
  };

  const body = (
    <div
      className={cx(
        'min-h-0 flex-1 overflow-y-auto overscroll-contain',
        padded ? cx(boxPaddingXClasses[density][size], boxPaddingYClasses[density][size]) : ''
      )}
    >
      {children}
    </div>
  );

  if (edge) {
    return (
      <React.Suspense fallback={null}>
        <SidebarDrawer
          // The panel the column turns into, so a ref follows the sidebar across
          // the breakpoint rather than going to null on a narrow screen. Null
          // while the drawer is shut, since there is no panel then.
          ref={setRootRef}
          side={edge}
          mode="overlay"
          open={open}
          onOpenChange={changeOpen}
          keepMounted={keepMounted}
          title={title}
          size={size}
          color={color}
          density={density}
          locale={locale}
          closeLabel={messages.closeSidebar}
          // An explicit width is the caller's decision and survives the change of
          // shape; the default one does not, because a column sized against the
          // article beside it and a panel sized against a phone are two different
          // numbers, and Drawer's own ladder already knows the second.
          extent={widthProp === undefined ? undefined : width}
          aria-label={title ? undefined : (label ?? messages.sidebar)}
          className={className}
          style={style}
          // The same spread the column below gets. Without it an `id`, a `data-*`
          // or an `aria-*` a caller wrote survived on a wide screen and vanished
          // on a narrow one — which is the worst shape that bug takes, because the
          // screen it disappears on is the one nobody develops against.
          {...props}
        >
          {children}
        </SidebarDrawer>
      </React.Suspense>
    );
  }

  return (
    <aside
      ref={setRootRef}
      aria-label={label ?? messages.sidebar}
      className={cx(
        'relative flex min-w-0 shrink-0 flex-col',
        'w-(--n-sidebar-w)',
        variantClasses[variant],
        divider
          ? cx(side === 'start' ? 'border-e' : 'border-s', '[border-color:var(--n-line)]')
          : '',
        layout.scroll === 'content'
          ? 'h-full'
          : sticky
            ? cx(
                'self-start',
                'sticky [top:var(--n-layout-header,0px)]',
                '[height:calc(100dvh-var(--n-layout-header,0px)-var(--n-layout-footer,0px))]'
              )
            : '',
        // What holds the first paint together. The server has no window to
        // measure, so it sends the column; this is what keeps that column off a
        // screen too narrow for it until `matchMedia` can say the same thing.
        expandedOnlyClasses[collapseBelow],
        transitionClasses,
        className
      )}
      style={
        {
          ...surfaceSlots(color, elevation),
          '--n-sidebar-w': width,
          ...style
        } as React.CSSProperties
      }
      {...props}
    >
      {body}

      {resizable ? (
        <div
          ref={handleRef}
          role="separator"
          aria-orientation="vertical"
          aria-label={messages.resizeSidebar}
          tabIndex={0}
          className={cx(
            // Straddling the edge rather than sitting inside it: a hairline one
            // pixel wide is a target one pixel wide, which is not a target. The
            // same split between what is drawn and what can be grabbed that a
            // scrollbar makes, and that Panes makes.
            // `touch-none`, or a finger dragging the edge scrolls the page and
            // the browser cancels the pointer a few pixels in.
            'neba-hit absolute inset-y-0 z-1 w-2 cursor-col-resize touch-none',
            side === 'start' ? 'end-0 -me-1' : 'start-0 -ms-1',
            'bg-transparent hover:bg-(--n-soft) data-[dragging]:bg-(--n-soft)',
            transitionClasses,
            dragPressClasses,
            // No `[outline:none]` beside it: the house transition already declares
            // the ring at rest for the colour to travel from, and two `outline`
            // shorthands of equal specificity are decided by the order Tailwind
            // generated them in rather than by intent. Inside the edge, because
            // the handle runs the sidebar's full height, and a page shell that
            // fills the window clips at its top and bottom.
            'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-[-2px]'
          )}
          onPointerDown={beginDrag}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();

            const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
            const outwards = (side === 'start') === rtl ? -1 : 1;
            nudge((event.key === 'ArrowRight' ? KEYBOARD_STEP : -KEYBOARD_STEP) * outwards);
          }}
        />
      ) : null}
    </aside>
  );
});
