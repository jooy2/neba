import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { BottomNavigationItem, FloatingBottomNavigation } from 'neba';

/** Whether a destination's name is being drawn rather than merely said. */
function drawn(screen: Awaited<ReturnType<typeof render>>, name: string) {
  return screen.getByText(name).element().closest('[data-drawn]') !== null;
}

/** Two frames, which is long enough for a ResizeObserver to have spoken. */
function nextFrames() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/** The highlight, which is the bar's own rather than the current item's. */
function tile(screen: Awaited<ReturnType<typeof render>>) {
  return screen
    .getByTestId('bar')
    .element()
    .querySelector<HTMLElement>(':scope > span[aria-hidden="true"]');
}

describe('FloatingBottomNavigation', () => {
  describe('rendering', () => {
    it('renders a nav holding one control per destination', async () => {
      const screen = await render(
        <FloatingBottomNavigation label="Main">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await expect.element(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
      expect(screen.getByRole('button').elements()).toHaveLength(2);
    });

    it('takes the same item a full-width bar takes, with an href and all', async () => {
      const screen = await render(
        <FloatingBottomNavigation>
          <BottomNavigationItem value="home" href="/home">
            Home
          </BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await expect
        .element(screen.getByRole('link', { name: 'Home' }))
        .toHaveAttribute('href', '/home');
    });

    it('floats clear of the bottom edge, and says how far', async () => {
      const screen = await render(
        <FloatingBottomNavigation offset={24} safeArea={false} data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      const bar = screen.getByTestId('bar').element() as HTMLElement;

      expect(bar).toHaveClass('fixed', 'bottom-(--n-nav-offset)');
      expect(bar.style.getPropertyValue('--n-nav-offset')).toBe('24px');
    });

    it('adds the safe area to the offset rather than to the sheet', async () => {
      const screen = await render(
        <FloatingBottomNavigation data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(
        (screen.getByTestId('bar').element() as HTMLElement).style.getPropertyValue(
          '--n-nav-offset'
        )
      ).toBe('calc(16px + env(safe-area-inset-bottom))');
    });

    // A bar in a region of the page is not against the screen's edge, so the
    // inset would only lift it off the bottom of its region.
    it('leaves the safe area off a bar placed in a region', async () => {
      const screen = await render(
        <FloatingBottomNavigation position="absolute" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(
        (screen.getByTestId('bar').element() as HTMLElement).style.getPropertyValue(
          '--n-nav-offset'
        )
      ).toBe('16px');
    });

    it('goes back into the flow when it is told to', async () => {
      const screen = await render(
        <FloatingBottomNavigation position="static" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).not.toHaveClass('fixed');
      expect(screen.getByTestId('bar').element()).toHaveClass('mx-auto', 'w-fit');
    });

    it('can belong to a region rather than to the window', async () => {
      const screen = await render(
        <FloatingBottomNavigation position="absolute" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass(
        'absolute',
        'bottom-(--n-nav-offset)'
      );
    });

    // Two utilities setting `position` is a coin toss decided by the order of
    // the generated stylesheet, and the toss went the wrong way: a bar that was
    // told to pin itself to a region was laid out in the flow instead.
    it('is positioned exactly once, whatever it was told to be', async () => {
      const screen = await render(
        <FloatingBottomNavigation position="absolute" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      const bar = screen.getByTestId('bar').element();

      // No component test loads CSS, so what is checked is what was *asked*
      // for: one utility setting `position`, not two arguing about it.
      expect(bar).toHaveClass('absolute');
      expect(bar).not.toHaveClass('relative');
    });

    it('positions itself anyway when it is left in the flow, so the highlight has somewhere to sit', async () => {
      const screen = await render(
        <FloatingBottomNavigation position="static" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass('relative');
    });

    it('is a stadium rather than a sheet with the corners cut', async () => {
      const screen = await render(
        <FloatingBottomNavigation data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass('rounded-full');
    });

    it('cuts its destinations the same way', async () => {
      const screen = await render(
        <FloatingBottomNavigation>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByRole('button', { name: 'Home' }).element()).toHaveClass('rounded-full');
    });

    it('keeps caller-supplied class names alongside its own, and forwards the rest', async () => {
      const screen = await render(
        <FloatingBottomNavigation className="my-own-class" id="main-nav" data-testid="bar">
          <BottomNavigationItem value="home" className="my-item-class">
            Home
          </BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass('my-own-class');
      expect(screen.getByTestId('bar').element()).toHaveAttribute('id', 'main-nav');
      expect(screen.getByRole('button', { name: 'Home' }).element()).toHaveClass('my-item-class');
    });
  });

  describe('choosing a destination', () => {
    it('marks the current one', async () => {
      const screen = await render(
        <FloatingBottomNavigation value="search">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await expect
        .element(screen.getByRole('button', { name: 'Search' }))
        .toHaveAttribute('aria-current', 'page');
    });

    it('reports the destination that was pressed', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <FloatingBottomNavigation onValueChange={onValueChange}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      expect(onValueChange).toHaveBeenCalledWith('search');
    });

    it('keeps the choice in an uncontrolled bar', async () => {
      const screen = await render(
        <FloatingBottomNavigation defaultValue="home">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      await expect
        .element(screen.getByRole('button', { name: 'Search' }))
        .toHaveAttribute('aria-current', 'page');
    });

    it('leaves a controlled bar where it was put', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <FloatingBottomNavigation value="home" onValueChange={onValueChange}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      expect(onValueChange).toHaveBeenCalledWith('search');
      await expect
        .element(screen.getByRole('button', { name: 'Home' }))
        .toHaveAttribute('aria-current', 'page');
    });

    it('stops every destination answering when the bar is disabled', async () => {
      const screen = await render(
        <FloatingBottomNavigation disabled>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'Home' })).toBeDisabled();
    });
  });

  describe('the highlight', () => {
    // It belongs to the bar rather than to the item that is current, which is
    // the whole of why it can travel: an item painting its own background can
    // only switch it on and off.
    it('is measured off the destination the reader is on', async () => {
      const screen = await render(
        <FloatingBottomNavigation defaultValue="home" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      const current = screen.getByRole('button', { name: 'Home' }).element() as HTMLElement;

      await expect
        .poll(() => tile(screen)?.style.getPropertyValue('--n-nav-w'))
        .toBe(`${current.offsetWidth}px`);
      expect(tile(screen)?.style.getPropertyValue('--n-nav-x')).toBe(`${current.offsetLeft}px`);
    });

    it('travels to the destination that was pressed', async () => {
      const screen = await render(
        <FloatingBottomNavigation defaultValue="home" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      const next = screen.getByRole('button', { name: 'Search' }).element() as HTMLElement;

      await expect
        .poll(() => tile(screen)?.style.getPropertyValue('--n-nav-x'))
        .toBe(`${next.offsetLeft}px`);
    });

    it('goes away for a value no destination carries', async () => {
      const bar = (value: string) => (
        <FloatingBottomNavigation value={value} data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );
      const screen = await render(bar('home'));

      await expect.poll(() => tile(screen)?.hidden).toBe(false);

      await screen.rerender(bar('settings'));

      expect(tile(screen)?.hidden).toBe(true);
    });

    // And nothing is announced as the page being on, either.
    it('marks no destination for a value none of them carries', async () => {
      const screen = await render(
        <FloatingBottomNavigation value="settings" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );
      const root = screen.getByTestId('bar').element();

      expect(root.querySelector('[data-nav-item][aria-current]')).toBeNull();
    });

    // Two names of the same width travel without changing the bar's width, so
    // no resize follows them; the end of their transition is what re-measures.
    it('lands where the destination finished when its name has arrived', async () => {
      const screen = await render(
        <FloatingBottomNavigation defaultValue="home" data-testid="bar" style={{ width: 400 }}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      const home = screen.getByRole('button', { name: 'Home' }).element() as HTMLElement;

      await expect
        .poll(() => tile(screen)?.style.getPropertyValue('--n-nav-w'))
        .toBe(`${home.offsetWidth}px`);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      home.style.paddingInline = '40px';
      home.dispatchEvent(
        new TransitionEvent('transitionend', {
          propertyName: 'grid-template-columns',
          bubbles: true
        })
      );

      expect(tile(screen)?.style.getPropertyValue('--n-nav-w')).toBe(`${home.offsetWidth}px`);
    });

    // A name is the destination's own business, and the bar used to hear about
    // it by measuring again on every new `children`, which is every render.
    it('follows a name that changes size', async () => {
      const bar = (name: string) => (
        <FloatingBottomNavigation value="home" labels="all" data-testid="bar">
          <BottomNavigationItem value="home">{name}</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );
      const screen = await render(bar('Home'));

      await expect.poll(() => tile(screen)?.hidden).toBe(false);
      await nextFrames();

      const before = tile(screen)?.style.getPropertyValue('--n-nav-w');

      await screen.rerender(bar('Home and everything in it'));

      const home = screen
        .getByRole('button', { name: 'Home and everything in it' })
        .element() as HTMLElement;

      await expect
        .poll(() => tile(screen)?.style.getPropertyValue('--n-nav-w'))
        .toBe(`${home.offsetWidth}px`);
      expect(tile(screen)?.style.getPropertyValue('--n-nav-w')).not.toBe(before);
    });

    it('follows the current destination when the bar is reordered', async () => {
      const bar = (order: string[]) => (
        <FloatingBottomNavigation value="search" labels="all" data-testid="bar">
          {order.map((value) => (
            <BottomNavigationItem key={value} value={value}>
              {value}
            </BottomNavigationItem>
          ))}
        </FloatingBottomNavigation>
      );
      const screen = await render(bar(['home', 'inbox', 'search']));

      await expect.poll(() => tile(screen)?.hidden).toBe(false);
      await nextFrames();

      const before = tile(screen)?.style.getPropertyValue('--n-nav-x');

      await screen.rerender(bar(['search', 'home', 'inbox']));

      const search = screen.getByRole('button', { name: 'search' }).element() as HTMLElement;

      await expect
        .poll(() => tile(screen)?.style.getPropertyValue('--n-nav-x'))
        .toBe(`${search.offsetLeft}px`);
      expect(tile(screen)?.style.getPropertyValue('--n-nav-x')).not.toBe(before);
    });

    // Every render of the parent was a new `children`, and every new `children`
    // was a measurement: a layout of the page, to read four offsets that had
    // not moved.
    it('reads no layout when its parent renders again with the same destinations', async () => {
      const bar = () => (
        <FloatingBottomNavigation value="home" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );
      const screen = await render(bar());
      const root = screen.getByTestId('bar').element();

      await expect.poll(() => tile(screen)?.hidden).toBe(false);
      await nextFrames();

      const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
      let reads = 0;

      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
        configurable: true,
        get(this: HTMLElement) {
          if (root.contains(this)) reads += 1;

          return original?.get?.call(this);
        }
      });

      try {
        await screen.rerender(bar());
        await nextFrames();
      } finally {
        if (original) Object.defineProperty(HTMLElement.prototype, 'offsetLeft', original);
      }

      expect(reads).toBe(0);
    });

    it('is not drawn at all until a destination is current', async () => {
      const screen = await render(
        <FloatingBottomNavigation data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
      expect(tile(screen)).toBeNull();
    });

    it('leaves the item to carry the colour rather than a second fill', async () => {
      const screen = await render(
        <FloatingBottomNavigation defaultValue="home" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(screen.getByRole('button', { name: 'Home' }).element()).not.toHaveClass(
        'bg-(--n-soft)'
      );
      expect(screen.getByRole('button', { name: 'Home' }).element()).toHaveClass(
        'text-(--n-on-tint)'
      );
    });
  });

  describe('labels', () => {
    // The floating bar is only as wide as what is in it, so it names the
    // destination the reader is on and no other — the names it does not draw
    // are still what give the glyphs beside them an accessible name.
    it('draws only the current name by default', async () => {
      const screen = await render(
        <FloatingBottomNavigation value="home">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      // A name the floating bar is not drawing is collapsed rather than
      // clipped: the box it is in travels between nothing and the width of the
      // words, which is what lets the bar re-shape itself around the
      // destination that was pressed.
      expect(drawn(screen, 'Home')).toBe(true);
      expect(drawn(screen, 'Search')).toBe(false);
    });

    it('draws every name when it is asked to', async () => {
      const screen = await render(
        <FloatingBottomNavigation value="home" labels="all">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(drawn(screen, 'Search')).toBe(true);
    });

    // The bug this pins: the name used to collapse in *both* axes, so an item
    // without one was shorter than an item with one — and because a press
    // animates two items at once, one losing its name and one gaining it, the
    // tallest item in the row dipped in the middle of every transition and took
    // the bar's height down with it.
    it('holds every destination at one height, named or not', async () => {
      const screen = await render(
        <FloatingBottomNavigation value="home">
          <BottomNavigationItem value="home" icon={<svg />}>
            Home
          </BottomNavigationItem>
          <BottomNavigationItem value="search" icon={<svg />}>
            Search
          </BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      const named = screen.getByRole('button', { name: 'Home' }).element() as HTMLElement;
      const unnamed = screen.getByRole('button', { name: 'Search' }).element() as HTMLElement;

      expect(unnamed.offsetHeight).toBe(named.offsetHeight);
    });

    it('keeps the bar the same height as the current destination moves', async () => {
      const screen = await render(
        <FloatingBottomNavigation value="home" data-testid="bar">
          <BottomNavigationItem value="home" icon={<svg />}>
            Home
          </BottomNavigationItem>
          <BottomNavigationItem value="search" icon={<svg />}>
            Search
          </BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      const bar = screen.getByTestId('bar').element() as HTMLElement;
      const before = bar.offsetHeight;

      await screen.rerender(
        <FloatingBottomNavigation value="search" data-testid="bar">
          <BottomNavigationItem value="home" icon={<svg />}>
            Home
          </BottomNavigationItem>
          <BottomNavigationItem value="search" icon={<svg />}>
            Search
          </BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      expect(bar.offsetHeight).toBe(before);
    });

    it('keeps an undrawn name in the document, so the item still has one', async () => {
      const screen = await render(
        <FloatingBottomNavigation labels="none">
          <BottomNavigationItem value="home" icon={<svg />}>
            Home
          </BottomNavigationItem>
        </FloatingBottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
      expect(drawn(screen, 'Home')).toBe(false);
    });
  });
});
