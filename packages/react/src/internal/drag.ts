/**
 * Everything a pointer drag takes from outside itself, and the one function
 * that gives all of it back.
 *
 * Five things drag something through it: a Sidebar's edge, a Panes boundary, a
 * WindowPane by its bar or its corner, a chart brush's window and its handles,
 * and a DataTable's column rule, its column headers and a run of its rows. A
 * ScrollZone's strip takes only `drawnScale`, since it claims the pointer at
 * its drag threshold rather than on the press. The arithmetic differs in every
 * one of them and stays where it is. What was written six times and
 * had already drifted is the scaffold around it — three listeners, a
 * `dataset.dragging`, the document's text selection, and a teardown an unmount
 * can call.
 *
 * The drift is the reason this exists rather than the repetition. A DataTable's
 * column resize was the one copy with no selection suppression in it, so
 * dragging a column boundary in Safari selected the text of every cell the
 * pointer crossed; and it was the one with no unmount teardown, so a table that
 * went away mid-drag left two listeners on a detached node. Its row-range drag
 * was the last copy and had the same hole in it, over more cells.
 *
 * There is deliberately **no requestAnimationFrame in here.** A `pointermove`
 * is already delivered once per frame in every browser the library supports —
 * `pointerrawupdate` is the uncoalesced one — so coalescing again would buy
 * nothing and cost a frame of latency on the one gesture where latency is the
 * whole feel of it.
 */

/**
 * The selection, taken for the length of a gesture.
 *
 * Written prefixed and through `setProperty` because WebKit implements only
 * `-webkit-user-select`: `style.userSelect = 'none'` hangs a plain JavaScript
 * property off the object and Safari goes on selecting text through the whole
 * drag. It is taken off the document rather than fixed with `preventDefault`,
 * which would also stop the browser focusing what was pressed.
 */
function takeSelection(): () => void {
  const body = document.body;
  const previous = body.style.getPropertyValue('-webkit-user-select');

  body.style.setProperty('-webkit-user-select', 'none');

  return () => {
    // Removed rather than blanked, so a page that never wrote the property
    // inline is left with the declaration it actually had.
    if (previous) body.style.setProperty('-webkit-user-select', previous);
    else body.style.removeProperty('-webkit-user-select');
  };
}

/**
 * How many screen pixels one of an element's own layout pixels is drawn as, on
 * each axis.
 *
 * A pointer moves in screen pixels and an element is laid out in its own.
 * Inside a scaled ancestor — a Mockup's screen, a zoom entrance part way
 * through — the two differ, and a drag taken one to one moves an edge by the
 * wrong amount: at a scale of 0.3, a third as far as the hand did. A pointer
 * delta divided by this is a distance in the element's own pixels. An element
 * with no box is taken as unscaled rather than divided by.
 */
export function drawnScale(element: HTMLElement): { x: number; y: number } {
  const bounds = element.getBoundingClientRect();

  return {
    x: element.offsetWidth > 0 ? bounds.width / element.offsetWidth || 1 : 1,
    y: element.offsetHeight > 0 ? bounds.height / element.offsetHeight || 1 : 1
  };
}

export interface PointerDragOptions {
  /**
   * The element the three listeners go on, and the one the pointer is captured
   * to. Capture is what retargets every later event here, so a drag survives
   * the pointer leaving the element it started on.
   */
  target: HTMLElement;
  /**
   * Whether the pointer is captured to `target`. Without it the listeners go on
   * the target's document, which hears the gesture wherever the pointer goes.
   *
   * It is for a drag that starts on something the reader may only have meant
   * to press. A captured pointer's `click` and `dblclick` go to the capturing
   * element rather than to what is under the pointer, so capturing on the press
   * takes the click away from a row's `onClick` or a sort button inside a
   * header in every browser, whether or not the pointer moved.
   * @default true
   */
  capture?: boolean;
  /** The pointer that started it. */
  pointerId: number;
  /** Every move until the gesture ends. */
  onMove: (event: PointerEvent) => void;
  /**
   * The gesture ended the way it was meant to — the pointer was released.
   *
   * A `pointercancel` counts: the gesture is over and the caller wants to know
   * where it settled. What does **not** count is the drag being torn down by an
   * unmount — a component that disappeared did not finish resizing, and telling
   * a caller it did would set state on the way out of the tree. That split is
   * why `release` and `onEnd` are two things.
   */
  onEnd?: () => void;
  /**
   * Whether the document's text selection is taken for the length of it.
   * @default true
   */
  selectable?: boolean;
  /**
   * Marks the target while it runs, for `data-[dragging]` to style against.
   * @default true
   */
  mark?: boolean;
}

/**
 * Starts a drag. Returns `release` — everything above, given back.
 *
 * Call `release` from an unmount effect. It is idempotent, so the pointer's own
 * `pointerup` calling it first costs nothing.
 */
export function beginPointerDrag({
  target,
  pointerId,
  onMove,
  onEnd,
  capture = true,
  selectable = true,
  mark = true
}: PointerDragOptions): () => void {
  const restoreSelection = selectable ? takeSelection() : null;
  const listener: HTMLElement | Document = capture ? target : target.ownerDocument;

  if (mark) {
    target.dataset.dragging = 'true';
  }

  // Capture is an optimisation and not a requirement — the three listeners are
  // on the target either way — so a failure to take it must not stop the drag.
  // `setPointerCapture` throws `NotFoundError` for a pointer that is no longer
  // active, which is a pointer lifted between the `pointerdown` and this call,
  // and an exception escaping a React event handler takes the page down.
  if (capture) {
    try {
      target.setPointerCapture?.(pointerId);
    } catch {
      // Nothing to do. The gesture works without it, over a smaller area.
    }
  }

  let running = true;

  const release = () => {
    if (!running) {
      return;
    }

    running = false;
    listener.removeEventListener('pointermove', onMove as EventListener);
    listener.removeEventListener('pointerup', end);
    listener.removeEventListener('pointercancel', end);

    if (mark) {
      delete target.dataset.dragging;
    }

    restoreSelection?.();
  };

  const end = () => {
    release();
    onEnd?.();
  };

  listener.addEventListener('pointermove', onMove as EventListener);
  listener.addEventListener('pointerup', end);
  listener.addEventListener('pointercancel', end);

  return release;
}
