import { describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { Carousel } from 'neba';
import { ko, registerMessages } from 'neba/locales';

/* The library ships English; a `locale` prop answers for a language the
   project has registered. These assertions are about the prop, so the
   languages they name are registered here the way a consumer would. */
registerMessages('ko', ko);

/*
 * The reduced-motion answer, switchable per test. The media module keeps one
 * `MediaQueryList` per query for the life of the page, so the list is wrapped
 * once, before anything asks, and `matches` is read from here.
 */
let reduceMotion = false;
const matchMedia = window.matchMedia.bind(window);

window.matchMedia = (query: string) => {
  const list = matchMedia(query);

  if (!query.includes('prefers-reduced-motion')) {
    return list;
  }

  return new Proxy(list, {
    get(target, key) {
      if (key === 'matches') {
        return reduceMotion;
      }
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
};

/** Three slides with something findable in each. */
const slides = [<p key="a">Alpha</p>, <p key="b">Bravo</p>, <p key="c">Charlie</p>];

describe('Carousel', () => {
  describe('rendering', () => {
    it('renders a named carousel region', async () => {
      const screen = await render(<Carousel label="Gallery">{slides}</Carousel>);

      await expect.element(screen.getByRole('region', { name: 'Gallery' })).toBeInTheDocument();
    });

    it('wraps every top-level child in a slide of its own', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      await expect.element(screen.getByRole('group', { name: 'Slide 1 of 3' })).toBeInTheDocument();
      await expect.element(screen.getByRole('group', { name: 'Slide 3 of 3' })).toBeInTheDocument();
    });

    it('keeps every slide in the document, so nothing is unreachable', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      await expect.element(screen.getByText('Alpha')).toBeInTheDocument();
      await expect.element(screen.getByText('Charlie')).toBeInTheDocument();
    });

    it('reflects a changed set of slides on re-render', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      await screen.rerender(
        <Carousel>
          <p>Delta</p>
        </Carousel>
      );

      await expect.element(screen.getByText('Delta')).toBeInTheDocument();
      expect(screen.getByText('Alpha').query()).toBeNull();
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(<Carousel className="my-own-class">{slides}</Carousel>);

      expect(screen.getByRole('region').element()).toHaveClass('my-own-class');
    });

    it('names each slide through slideLabel', async () => {
      const screen = await render(
        <Carousel slideLabel={(index, count) => `${index}/${count}`}>{slides}</Carousel>
      );

      await expect.element(screen.getByRole('group', { name: '2/3' })).toBeInTheDocument();
    });
  });

  describe('chrome', () => {
    it('draws arrows and dots by default', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      await expect
        .element(screen.getByRole('button', { name: 'Previous slide' }))
        .toBeInTheDocument();
      await expect.element(screen.getByRole('button', { name: 'Next slide' })).toBeInTheDocument();
      await expect
        .element(screen.getByRole('button', { name: 'Slide 2 of 3' }))
        .toBeInTheDocument();
    });

    it('drops them when asked', async () => {
      const screen = await render(
        <Carousel arrows={false} indicators={false}>
          {slides}
        </Carousel>
      );

      expect(screen.getByRole('button', { name: 'Next slide' }).query()).toBeNull();
      expect(screen.getByRole('button', { name: 'Slide 2 of 3' }).query()).toBeNull();
    });

    it('has nothing to steer with a single slide', async () => {
      const screen = await render(
        <Carousel>
          <p>Only</p>
        </Carousel>
      );

      expect(screen.getByRole('button', { name: 'Next slide' }).query()).toBeNull();
    });
  });

  describe('navigation', () => {
    it('moves to the next slide and marks its dot as current', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      await expect
        .element(screen.getByRole('button', { name: 'Slide 1 of 3' }))
        .toHaveAttribute('aria-current', 'true');

      await screen.getByRole('button', { name: 'Next slide' }).click();

      await expect
        .element(screen.getByRole('button', { name: 'Slide 2 of 3' }))
        .toHaveAttribute('aria-current', 'true');
    });

    it('jumps straight to a slide from its dot', async () => {
      const onValueChange = vi.fn();
      const screen = await render(<Carousel onValueChange={onValueChange}>{slides}</Carousel>);

      await screen.getByRole('button', { name: 'Slide 3 of 3' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith(2);
    });

    it('wraps at the ends while looping', async () => {
      const onValueChange = vi.fn();
      const screen = await render(<Carousel onValueChange={onValueChange}>{slides}</Carousel>);

      await screen.getByRole('button', { name: 'Previous slide' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith(2);
    });

    it('goes inert at the ends when it does not loop', async () => {
      const screen = await render(<Carousel loop={false}>{slides}</Carousel>);

      await expect
        .element(screen.getByRole('button', { name: 'Previous slide' }))
        .toHaveAttribute('aria-disabled', 'true');
      await expect
        .element(screen.getByRole('button', { name: 'Next slide' }))
        .not.toHaveAttribute('aria-disabled', 'true');
    });

    // A `disabled` arrow hands the focus to the document, and the blur that
    // makes restarts the rotation the focus had paused.
    it('keeps the focus on an arrow the press ran out', async () => {
      const screen = await render(<Carousel loop={false}>{slides}</Carousel>);
      const next = screen.getByRole('button', { name: 'Next slide' });

      await next.click();
      await next.click();

      await expect.element(next).toHaveAttribute('aria-disabled', 'true');
      await expect.element(next).toHaveFocus();
    });

    it('honours a controlled value and does not move on its own', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <Carousel value={1} onValueChange={onValueChange}>
          {slides}
        </Carousel>
      );

      await expect
        .element(screen.getByRole('button', { name: 'Slide 2 of 3' }))
        .toHaveAttribute('aria-current', 'true');

      await screen.getByRole('button', { name: 'Next slide' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith(2);
      // The parent said 1 and never said otherwise, so 1 is where it stays.
      await expect
        .element(screen.getByRole('button', { name: 'Slide 2 of 3' }))
        .toHaveAttribute('aria-current', 'true');
    });

    it('scrolls the strip and leaves the page where the reader put it', async () => {
      // Nothing loads Tailwind into the test run, so the few rules that make the
      // track a horizontal scroller are written out here.
      const sheet = document.createElement('style');

      sheet.textContent =
        '.flex{display:flex}.overflow-x-auto{overflow-x:auto}.shrink-0{flex-shrink:0}.basis-full{flex-basis:100%}';
      document.head.append(sheet);

      const strip = (value: number) => (
        <div>
          <div style={{ width: 300 }}>
            <Carousel value={value}>{slides}</Carousel>
          </div>
          <div style={{ height: 3000 }} />
        </div>
      );
      try {
        const screen = await render(strip(0));

        window.scrollTo(0, 1500);
        await screen.rerender(strip(1));

        const track = screen.getByRole('group', { name: 'Carousel' }).element() as HTMLElement;

        await expect.poll(() => track.scrollLeft).toBeGreaterThan(0);
        expect(window.scrollY).toBe(1500);
      } finally {
        sheet.remove();
        window.scrollTo(0, 0);
      }
    });

    // A refused swipe left the strip on the slide the reader swiped to, and
    // the flag that marks a swipe swallowed the owner's next change.
    it('goes back after a swipe a controlled owner refuses, and still follows the owner', async () => {
      const sheet = document.createElement('style');

      sheet.textContent =
        '.flex{display:flex}.overflow-x-auto{overflow-x:auto}.shrink-0{flex-shrink:0}.basis-full{flex-basis:100%}';
      document.head.append(sheet);

      const onValueChange = vi.fn();
      const strip = (value: number) => (
        <Carousel value={value} onValueChange={onValueChange}>
          {slides}
        </Carousel>
      );

      try {
        const screen = await render(strip(0));
        const track = screen.getByRole('group', { name: 'Carousel' }).element() as HTMLElement;
        const third = screen.getByText('Charlie').element() as HTMLElement;

        // A slide is the track's own width, whatever the stylesheet left it at.
        track.scrollLeft = track.clientWidth;

        await vi.waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(1));
        await expect.poll(() => track.scrollLeft).toBe(0);

        await new Promise((resolve) => setTimeout(resolve, 750));
        await screen.rerender(strip(2));

        // The third slide against the track's edge, within the fraction of a
        // pixel a flex basis leaves, rather than an offset of twice
        // `clientWidth`. That is rounded, and the track's own width need not be
        // a whole number: at 153.78 pixels the strip ran out of scroll at
        // 307.57, short of the 308 the offset asked for.
        await expect
          .poll(() =>
            Math.abs(third.getBoundingClientRect().left - track.getBoundingClientRect().left)
          )
          .toBeLessThan(1);
      } finally {
        sheet.remove();
      }
    });

    // The first effect skipped every scroll, so the dots said slide 3 while
    // the track still showed slide 1.
    it('scrolls the strip to a defaultValue past the first slide', async () => {
      const sheet = document.createElement('style');

      sheet.textContent =
        '.flex{display:flex}.overflow-x-auto{overflow-x:auto}.shrink-0{flex-shrink:0}.basis-full{flex-basis:100%}';
      document.head.append(sheet);

      try {
        const screen = await render(
          <div style={{ width: 300 }}>
            <Carousel defaultValue={2}>{slides}</Carousel>
          </div>
        );
        const track = screen.getByRole('group', { name: 'Carousel' }).element() as HTMLElement;
        const third = screen.getByText('Charlie').element() as HTMLElement;

        // On the third slide, within the fraction of a pixel a flex basis leaves,
        // and not merely somewhere past the first.
        await expect
          .poll(() =>
            Math.abs(third.getBoundingClientRect().left - track.getBoundingClientRect().left)
          )
          .toBeLessThan(1);
        expect(track.scrollLeft).toBeGreaterThan(0);
      } finally {
        sheet.remove();
      }
    });

    // The effect only runs once the page is running, so a server's HTML showed
    // the first slide until hydration. `scroll-initial-target` opens the strip
    // on the right one from the first paint where the browser has it.
    it('marks the slide a defaultValue opens on in the server HTML', () => {
      const host = document.createElement('div');

      host.innerHTML = renderToString(<Carousel defaultValue={2}>{slides}</Carousel>);

      // The attribute as written: an engine without the property drops it from
      // the parsed style, and the server's HTML is what is being checked.
      const marked = [...host.querySelectorAll('[aria-roledescription="slide"]')].map(
        (slide) => slide.getAttribute('style') ?? ''
      );

      expect(marked).toEqual(['', '', 'scroll-initial-target:nearest']);
      expect(renderToString(<Carousel>{slides}</Carousel>)).not.toContain('scroll-initial-target');
    });

    it.skipIf(!CSS.supports('scroll-initial-target', 'nearest'))(
      'leaves the mark where it was when the slide changes',
      async () => {
        const screen = await render(<Carousel defaultValue={1}>{slides}</Carousel>);

        await screen.getByRole('button', { name: 'Slide 3 of 3' }).click();

        const marked = [
          ...screen.container.querySelectorAll<HTMLElement>('[aria-roledescription="slide"]')
        ].map((slide) => slide.style.getPropertyValue('scroll-initial-target'));

        expect(marked).toEqual(['', 'nearest', '']);
      }
    );

    it('starts on defaultValue', async () => {
      const screen = await render(<Carousel defaultValue={2}>{slides}</Carousel>);

      await expect
        .element(screen.getByRole('button', { name: 'Slide 3 of 3' }))
        .toHaveAttribute('aria-current', 'true');
    });
  });

  describe('style props', () => {
    it('maps color and elevation onto the surface slots', async () => {
      const screen = await render(
        <Carousel color="success" elevation={2}>
          {slides}
        </Carousel>
      );
      const element = screen.getByRole('region').element() as HTMLElement;

      expect(element.style.getPropertyValue('--n-line')).toBe('var(--neba-success-line)');
      expect(element.style.getPropertyValue('--n-elev')).toBe('var(--neba-shadow-2)');
    });

    it('never applies a transform, so no slide is resampled', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      expect(screen.getByRole('region').element().innerHTML).not.toContain('translate-x');
    });
  });

  /*
   * WCAG 2.2.2 asks for a mechanism to stop anything that starts moving on its
   * own, and hover and focus are not one: neither exists for a reader holding a
   * phone, and a magnified reader may never put the pointer over the strip at
   * all. So `autoPlay` draws a button, and the button is the first thing in the
   * frame.
   */
  describe('autoPlay', () => {
    it('draws no rotation control when it is not rotating', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);

      expect(screen.getByRole('button', { name: 'Pause slide show' }).query()).toBeNull();
    });

    // A strip of one has nowhere to go, so a button claiming to stop it would
    // have nothing behind it.
    it('draws none for a single slide', async () => {
      const screen = await render(<Carousel autoPlay>{slides.slice(0, 1)}</Carousel>);

      expect(screen.getByRole('button', { name: 'Pause slide show' }).query()).toBeNull();
    });

    it('draws one that says what it will do', async () => {
      const screen = await render(<Carousel autoPlay>{slides}</Carousel>);

      await expect
        .element(screen.getByRole('button', { name: 'Pause slide show' }))
        .toBeInTheDocument();
    });

    it('swaps its name once the slides have been stopped', async () => {
      const screen = await render(<Carousel autoPlay>{slides}</Carousel>);

      await screen.getByRole('button', { name: 'Pause slide show' }).click();

      await expect
        .element(screen.getByRole('button', { name: 'Play slide show' }))
        .toBeInTheDocument();
    });

    /*
     * Under the frame and beside the dots, never over a slide — which is what
     * makes it legible on a photograph without a plate of its own, and what
     * keeps it clear of the arrows on a carousel too short to hold both.
     *
     * The cost is that it comes after the strip in the tab order. It is a small
     * one: focus anywhere inside a carousel already stops it, so a reader on a
     * keyboard never watches it move on the way here.
     */
    it('draws the control under the frame rather than over a slide', async () => {
      const screen = await render(<Carousel autoPlay>{slides}</Carousel>);

      const control = screen.getByRole('button', { name: 'Pause slide show' }).element();
      const strip = screen.getByRole('group', { name: 'Carousel' }).element();
      const frame = strip.parentElement;

      expect(frame?.contains(control)).toBe(false);
      expect(strip.compareDocumentPosition(control)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    // The dots are the carousel's own centre line, so turning `autoPlay` on
    // must not move them. They are a column of their own between two equal
    // ones rather than half of a centred pair.
    it('keeps the control and the dots in one row', async () => {
      const screen = await render(<Carousel autoPlay>{slides}</Carousel>);

      const control = screen.getByRole('button', { name: 'Pause slide show' }).element();
      const dot = screen.getByRole('button', { name: 'Slide 1 of 3' }).element();

      expect(control.parentElement?.parentElement).toBe(dot.parentElement?.parentElement);
    });

    /*
     * The pointer and the focus each pause the strip on their own, so a test
     * about the timer has to keep both off it — including after the click that
     * stops it, which puts both back. The button beside the carousel is
     * somewhere to park them; without it this passes whether or not the control
     * does anything, because a carousel under the pointer was never advancing.
     */
    it('advances on its own, and stops for good when it is told to', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <>
          <button type="button">Away</button>
          <Carousel autoPlay interval={80} onValueChange={onValueChange}>
            {slides}
          </Carousel>
        </>
      );

      const away = screen.getByRole('button', { name: 'Away' });

      await away.click();
      await vi.waitFor(() => expect(onValueChange).toHaveBeenCalled());

      await screen.getByRole('button', { name: 'Pause slide show' }).click();
      await away.click();
      onValueChange.mockClear();

      await new Promise((resolve) => setTimeout(resolve, 260));

      expect(onValueChange).not.toHaveBeenCalled();
    });

    // The timer listed `go`, which an inline handler rebuilds on every render,
    // so a parent rendering faster than `interval` held the strip still.
    it('keeps turning under a parent that renders more often than the interval', async () => {
      const turns: number[] = [];

      function Ticking() {
        const [, setTick] = React.useState(0);

        React.useEffect(() => {
          const timer = window.setInterval(() => setTick((tick) => tick + 1), 15);
          return () => window.clearInterval(timer);
        }, []);

        return (
          <Carousel autoPlay interval={80} onValueChange={(next) => turns.push(next)}>
            {slides}
          </Carousel>
        );
      }

      const screen = await render(
        <>
          <button type="button">Away</button>
          <Ticking />
        </>
      );

      await screen.getByRole('button', { name: 'Away' }).click();
      await vi.waitFor(() => expect(turns.length).toBeGreaterThan(0), { timeout: 1000 });
    });

    // A reader who asked for less motion never sees it move, so there is no
    // rotation to stop and no control that claims to.
    it('neither starts nor offers a control under a reduced-motion preference', async () => {
      reduceMotion = true;

      try {
        const onValueChange = vi.fn();
        const screen = await render(
          <>
            <button type="button">Away</button>
            <Carousel autoPlay interval={60} onValueChange={onValueChange}>
              {slides}
            </Carousel>
          </>
        );

        await screen.getByRole('button', { name: 'Away' }).click();
        await new Promise((resolve) => setTimeout(resolve, 250));

        expect(onValueChange).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Pause slide show' }).query()).toBeNull();
      } finally {
        reduceMotion = false;
      }
    });

    // A tab in the background is not being read, and coming back to it three
    // slides on from where it was left is a slide show nobody watched.
    it('holds its place while the page is hidden', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <>
          <button type="button">Away</button>
          <Carousel autoPlay interval={60} onValueChange={onValueChange}>
            {slides}
          </Carousel>
        </>
      );

      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });

      try {
        await screen.getByRole('button', { name: 'Away' }).click();
        await new Promise((resolve) => setTimeout(resolve, 250));

        expect(onValueChange).not.toHaveBeenCalled();
      } finally {
        // The own property shadowed the one on the prototype; taking it off
        // puts the real answer back.
        delete (document as { hidden?: boolean }).hidden;
      }

      // And it was only the page being hidden that held it.
      await vi.waitFor(() => expect(onValueChange).toHaveBeenCalled());
    });

    // A strip scrolled out of view is not being watched, so it holds the slide
    // it was on and picks up again once it is back. Scrolled inside a box of
    // its own rather than the window, and out of the pointer's reach: moving
    // the page under a resting pointer put it over the next test's strip,
    // which paused that one on hover.
    it('holds its place while it is scrolled out of view', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <div data-testid="frame" style={{ height: 200, overflow: 'auto', pointerEvents: 'none' }}>
          <div style={{ height: 4000 }} />
          <Carousel autoPlay interval={60} onValueChange={onValueChange}>
            {slides}
          </Carousel>
        </div>
      );

      await new Promise((resolve) => setTimeout(resolve, 300));

      expect(onValueChange).not.toHaveBeenCalled();

      const frame = screen.getByTestId('frame').element();

      frame.scrollTop = frame.scrollHeight;

      await vi.waitFor(() => expect(onValueChange).toHaveBeenCalled());
    });

    // The observer answers a frame after the strip mounts, and a timer shorter
    // than that turned a strip below the fold once before it was told.
    it('waits for the first answer before it turns at all', async () => {
      const onValueChange = vi.fn();

      await render(
        <div style={{ height: 200, overflow: 'auto' }}>
          <div style={{ height: 4000 }} />
          <Carousel autoPlay interval={1} onValueChange={onValueChange}>
            {slides}
          </Carousel>
        </div>
      );

      await new Promise((resolve) => setTimeout(resolve, 200));

      expect(onValueChange).not.toHaveBeenCalled();
    });

    // A keyboard reader inside the strip is reading it, and a mouse passing over
    // the page on its way somewhere else is not a reason to start it again.
    it('stays held by the focus when the pointer passes over and leaves', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <Carousel autoPlay interval={60} onValueChange={onValueChange}>
          {slides}
        </Carousel>
      );
      const region = screen.getByRole('region').element();

      screen.getByRole('button', { name: 'Next slide' }).element().focus();
      region.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
      region.dispatchEvent(new PointerEvent('pointerout', { bubbles: true }));
      onValueChange.mockClear();

      await new Promise((resolve) => setTimeout(resolve, 200));

      expect(onValueChange).not.toHaveBeenCalled();
      // Held by the focus, an arrow press is the one change the reader needs to hear.
      expect(region.querySelector('[aria-live]')?.getAttribute('aria-live')).toBe('polite');
    });

    it('runs a caller\u2019s focus handler beside its own', async () => {
      const onFocus = vi.fn();
      const screen = await render(
        <Carousel autoPlay onFocus={onFocus}>
          {slides}
        </Carousel>
      );

      screen.getByRole('button', { name: 'Next slide' }).element().focus();

      expect(onFocus).toHaveBeenCalled();
      await expect
        .poll(() =>
          screen
            .getByRole('region')
            .element()
            .querySelector('[aria-live]')
            ?.getAttribute('aria-live')
        )
        .toBe('polite');
    });

    // The live region is silent while the slides move on their own, because one
    // that names a slide every five seconds is what makes a page unusable with a
    // screen reader. Stopping them is what turns it back on.
    it('starts announcing the slide again once it is stopped', async () => {
      const screen = await render(<Carousel autoPlay>{slides}</Carousel>);

      const region = screen.getByRole('region').element();
      const live = () => region.querySelector('[aria-live]');

      expect(live()?.getAttribute('aria-live')).toBe('off');

      await screen.getByRole('button', { name: 'Pause slide show' }).click();

      expect(live()?.getAttribute('aria-live')).toBe('polite');
    });

    it('takes words of its own over the locale', async () => {
      const screen = await render(
        <Carousel autoPlay locale="ko" pauseLabel="Hold">
          {slides}
        </Carousel>
      );

      await expect.element(screen.getByRole('button', { name: 'Hold' })).toBeInTheDocument();
    });
  });

  describe('locale', () => {
    it('names the control in the language it was given', async () => {
      const screen = await render(
        <Carousel autoPlay locale="ko">
          {slides}
        </Carousel>
      );

      await expect
        .element(screen.getByRole('button', { name: '슬라이드 쇼 일시정지' }))
        .toBeInTheDocument();
    });

    it('names the region, the arrows and every slide in the language it was given', async () => {
      const screen = await render(<Carousel locale="ko">{slides}</Carousel>);

      await expect.element(screen.getByRole('region', { name: '캐러셀' })).toBeInTheDocument();
      await expect
        .element(screen.getByRole('group', { name: '전체 3장 중 1장' }))
        .toBeInTheDocument();
      await expect
        .element(screen.getByRole('button', { name: '이전 슬라이드' }))
        .toBeInTheDocument();
    });

    it('takes words of its own over the locale', async () => {
      const screen = await render(
        <Carousel locale="ko" label="Gallery" slideLabel={(index) => `Photo ${index}`}>
          {slides}
        </Carousel>
      );

      await expect.element(screen.getByRole('region', { name: 'Gallery' })).toBeInTheDocument();
      await expect.element(screen.getByRole('group', { name: 'Photo 1' })).toBeInTheDocument();
    });
  });

  describe('identity', () => {
    it('keeps a slide mounted when another is put in front of it', async () => {
      const screen = await render(<Carousel>{slides}</Carousel>);
      const alpha = screen.getByText('Alpha').element();

      await screen.rerender(<Carousel>{[<p key="z">Zulu</p>, ...slides]}</Carousel>);

      expect(screen.getByText('Alpha').element()).toBe(alpha);
    });
  });
});
