'use client';

import * as React from 'react';
import { Dialog } from '../dialog/Dialog.js';
import { IconButton } from '../icon-button/IconButton.js';
import { Image } from '../image/Image.js';
import { ChevronIcon } from '../../internal/icons.js';
import { fillMessage, imageMessages, useMessages } from '../../internal/i18n.js';
import { cx, hasContent, metaTextClasses, srOnlyClasses } from '../../internal/styles.js';
import { isSideways, shownRatioOf } from './Gallery.js';
import type { GalleryMessages } from '../../internal/i18n.js';
import type { NebaImageFilter, NebaImageProtection, NebaImageWatermark } from '../image/Image.js';
import type { NebaGalleryItem } from './Gallery.js';

export interface GalleryViewerProps {
  items: readonly NebaGalleryItem[];
  /** Which picture is open, or `null` for none. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  locale?: string;
  filter?: NebaImageFilter | (string & {});
  watermark?: NebaImageWatermark;
  protect?: boolean | NebaImageProtection;
  /** Resolved by the Gallery, so the viewer resolves nothing a second time. */
  messages: GalleryMessages;
}

/**
 * One picture from a Gallery, full size, with the rest of the set an arrow key
 * away.
 *
 * A file of its own rather than a branch inside `Gallery`, and that is the
 * whole point of it: this is the only thing in the component that needs a
 * Dialog, and a Dialog is more than the gallery that opens it. Reached through
 * `React.lazy`, a wall of thumbnails costs nothing for a viewer nobody opened.
 *
 * The picture is not a Carousel. A carousel is a set somebody is being shown in
 * order, and this is one picture with a way to the next — so there is no
 * autoplay, no wrap, and the arrows stop at the ends rather than looping back
 * to a photograph the reader has already seen.
 */
export function GalleryViewer({
  items,
  index,
  onIndexChange,
  locale,
  filter,
  watermark,
  protect,
  messages
}: GalleryViewerProps) {
  const imageWords = useMessages(imageMessages, locale);
  const open = index !== null;
  const current = index === null ? undefined : items[index];
  const atStart = index === null || index <= 0;
  const atEnd = index === null || index >= items.length - 1;

  /** What the picture is called: the dialog's own title, said again as it changes. */
  const name = current?.title ?? current?.alt;
  const sideways = current !== undefined && isSideways(current);
  /*
   * The box is held before the picture arrives, so the buttons centred on it
   * do not jump when it does. With a ratio it is the shape the picture is
   * shown in, turned or not, as wide as the dialog allows and no taller than
   * the picture may be. Without one the frame is that height, and the picture
   * keeps its own shape inside it; turned, it spans the frame and `contain`
   * keeps the whole of it inside.
   */
  const shownRatio = current?.ratio === undefined ? null : shownRatioOf(current, 1);

  const go = (to: number) => {
    if (to >= 0 && to < items.length) onIndexChange(to);
  };

  /*
   * The arrows are bound on the dialog rather than on the buttons, because the
   * focus is wherever the reader last put it — on a button, on the picture, on
   * the × — and a key that only worked from one of those is a key that looks
   * broken from the other two. Escape is Base UI's and is left alone.
   */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (index === null || event.metaKey || event.ctrlKey || event.altKey) return;

    // The buttons swap sides under RTL, and the keys follow them: the arrow
    // that points at "next" is the one that goes there.
    const ahead = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(index + ahead);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index - ahead);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onIndexChange(null);
      }}
      size="xl"
      locale={locale}
      // A picture with an empty alt still titles the sheet, as an Image's
      // preview does: an empty title left the dialog with no name.
      title={
        current === undefined
          ? ''
          : hasContent(current.title)
            ? current.title
            : current.alt || imageWords.preview
      }
      description={current?.description}
      onKeyDown={onKeyDown}
    >
      <div className="flex flex-col gap-3">
        <div
          className={cx(
            'relative flex items-center justify-center',
            shownRatio === null ? 'h-[70vh]' : ''
          )}
        >
          {current ? (
            <Image
              // Keyed on the picture, so moving to the next one starts its own
              // load rather than showing the previous file under a new caption.
              key={current.id ?? current.src}
              src={current.full ?? current.src}
              // The tile's candidates, when there is no larger file named, so
              // the browser chooses one for the viewer's size. Not its `sizes`,
              // which describes the tile; and not beside a `full`, which a
              // `srcSet` would quietly outrank.
              srcSet={current.full === undefined ? current.srcSet : undefined}
              alt={current.alt}
              ratio={shownRatio ?? 'auto'}
              fit="contain"
              rounded="md"
              rotate={current.rotate}
              flip={current.flip}
              filter={filter}
              watermark={watermark}
              protect={protect}
              className={
                shownRatio !== null ? undefined : sideways ? 'max-h-[70vh]' : 'max-h-[70vh] w-auto'
              }
              classNames={
                shownRatio !== null || sideways
                  ? undefined
                  : { image: 'max-h-[70vh] w-auto object-contain' }
              }
              style={
                shownRatio !== null
                  ? { width: `min(100%, calc(70vh * ${shownRatio}))` }
                  : sideways
                    ? { width: '100%' }
                    : undefined
              }
            />
          ) : null}

          {items.length > 1 ? (
            <div className="pointer-events-none absolute inset-x-0 flex items-center justify-between px-1">
              <IconButton
                variant="solid"
                elevation={1}
                label={messages.previous}
                disabled={atStart}
                // A press that reaches the first picture runs the button out, and
                // a `disabled` button hands the focus to the page.
                focusableWhenDisabled
                className="pointer-events-auto"
                // Drawn pointing down and turned, which is the one allowance the
                // no-transform rule makes — and turned the other way under RTL,
                // where "previous" is on the other side of the frame.
                icon={
                  <span className="flex items-center rotate-90 rtl:-rotate-90">
                    <ChevronIcon />
                  </span>
                }
                onClick={() => go((index ?? 0) - 1)}
              />
              <IconButton
                variant="solid"
                elevation={1}
                label={messages.next}
                disabled={atEnd}
                focusableWhenDisabled
                className="pointer-events-auto"
                icon={
                  <span className="flex items-center -rotate-90 rtl:rotate-90">
                    <ChevronIcon />
                  </span>
                }
                onClick={() => go((index ?? 0) + 1)}
              />
            </div>
          ) : null}
        </div>

        {items.length > 1 ? (
          <p
            className={cx('m-0 text-center text-(--neba-muted-fg)', metaTextClasses.md)}
            // Announced when it changes, so an arrow key says where it landed
            // to a reader who cannot see the picture it landed on — and what
            // the picture is, which the focus left on the arrow never reads.
            aria-live="polite"
            aria-atomic="true"
          >
            {hasContent(name) ? <span className={srOnlyClasses}>{name}, </span> : null}
            <span>
              {fillMessage(messages.item, {
                index: String((index ?? 0) + 1),
                total: String(items.length)
              })}
            </span>
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
