import type * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { BottomNavigation, BottomNavigationItem } from 'neba';

describe('BottomNavigation', () => {
  describe('rendering', () => {
    it('renders a nav holding one control per destination', async () => {
      const screen = await render(
        <BottomNavigation label="Main">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      await expect.element(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
      expect(screen.getByRole('button').elements()).toHaveLength(2);
    });

    it('renders an item with an href as a link', async () => {
      const screen = await render(
        <BottomNavigation>
          <BottomNavigationItem value="home" href="/home">
            Home
          </BottomNavigationItem>
        </BottomNavigation>
      );

      await expect
        .element(screen.getByRole('link', { name: 'Home' }))
        .toHaveAttribute('href', '/home');
    });

    // The props are typed against a `<button>` and cast to an `<a>`, so a
    // `target` reaches the anchor at runtime whether or not TypeScript let it
    // through — and a destination opening in a new tab has to carry the same
    // `rel` a TextLink or a Menu row would give it.
    it('merges noopener into a destination that leaves this tab', async () => {
      const screen = await render(
        <BottomNavigation>
          <BottomNavigationItem value="docs" href="https://example.com" target="_blank">
            Docs
          </BottomNavigationItem>
        </BottomNavigation>
      );
      const rel =
        screen
          .getByRole('link', { name: 'Docs (opens in a new tab)' })
          .element()
          .getAttribute('rel') ?? '';

      expect(rel.split(' ').sort()).toEqual(['noopener', 'noreferrer']);
    });

    it('reflects a changed name on re-render', async () => {
      const screen = await render(
        <BottomNavigation>
          <BottomNavigationItem value="home">Before</BottomNavigationItem>
        </BottomNavigation>
      );

      await screen.rerender(
        <BottomNavigation>
          <BottomNavigationItem value="home">After</BottomNavigationItem>
        </BottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'After' })).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(
        <BottomNavigation className="my-own-class" data-testid="bar">
          <BottomNavigationItem value="home" className="my-item-class">
            Home
          </BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass('my-own-class');
      expect(screen.getByRole('button', { name: 'Home' }).element()).toHaveClass('my-item-class');
    });

    it('forwards unknown props to the root', async () => {
      const screen = await render(
        <BottomNavigation data-testid="bar" id="main-nav">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveAttribute('id', 'main-nav');
    });
  });

  describe('position', () => {
    it('is fixed to the bottom edge by default', async () => {
      const screen = await render(
        <BottomNavigation data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass('fixed', 'bottom-0', 'inset-x-0');
    });

    it('goes back into the flow when it is told to', async () => {
      const screen = await render(
        <BottomNavigation position="static" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).not.toHaveClass('fixed');
    });

    it('holds itself clear of the home indicator, and stops when asked', async () => {
      const screen = await render(
        <BottomNavigation data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).toHaveClass('pb-[env(safe-area-inset-bottom)]');

      await screen.rerender(
        <BottomNavigation safeArea={false} data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).not.toHaveClass(
        'pb-[env(safe-area-inset-bottom)]'
      );
    });

    // A bar in the flow, inside a card, is nowhere near the home indicator.
    it('leaves a static bar alone', async () => {
      const screen = await render(
        <BottomNavigation position="static" data-testid="bar">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByTestId('bar').element()).not.toHaveClass(
        'pb-[env(safe-area-inset-bottom)]'
      );
    });
  });

  describe('choosing a destination', () => {
    it('marks the current destination', async () => {
      const screen = await render(
        <BottomNavigation value="search">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      await expect
        .element(screen.getByRole('button', { name: 'Search' }))
        .toHaveAttribute('aria-current', 'page');
      expect(
        screen.getByRole('button', { name: 'Home' }).element().getAttribute('aria-current')
      ).toBeNull();
    });

    it('reports the destination that was pressed', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <BottomNavigation onValueChange={onValueChange}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      expect(onValueChange).toHaveBeenCalledWith('search');
    });

    // A link opened in a new tab left the page where it was and still moved the
    // bar to it.
    it('stays where it is for a link opened in another tab', async () => {
      const onValueChange = vi.fn();
      // Nothing here is meant to leave the page the test runs in.
      const stay = (event: React.MouseEvent) => event.preventDefault();
      const screen = await render(
        <BottomNavigation defaultValue="home" onValueChange={onValueChange}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="docs" href="/docs" target="_blank" onClick={stay}>
            Docs
          </BottomNavigationItem>
          <BottomNavigationItem value="news" href="/news" onClick={stay}>
            News
          </BottomNavigationItem>
        </BottomNavigation>
      );

      const press = (name: string, init: MouseEventInit = {}) =>
        screen
          .getByRole('link', { name, exact: false })
          .element()
          .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));

      press('Docs');
      press('News', { ctrlKey: true });
      press('News', { metaKey: true });

      expect(onValueChange).not.toHaveBeenCalled();

      press('News');

      expect(onValueChange).toHaveBeenCalledWith('news');
    });

    it('keeps the choice in an uncontrolled bar', async () => {
      const screen = await render(
        <BottomNavigation defaultValue="home">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      await expect
        .element(screen.getByRole('button', { name: 'Search' }))
        .toHaveAttribute('aria-current', 'page');
    });

    it('leaves a controlled bar where it was put', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <BottomNavigation value="home" onValueChange={onValueChange}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      await screen.getByRole('button', { name: 'Search' }).click();

      expect(onValueChange).toHaveBeenCalledWith('search');
      await expect
        .element(screen.getByRole('button', { name: 'Home' }))
        .toHaveAttribute('aria-current', 'page');
    });

    it('stops every destination answering when the bar is disabled', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <BottomNavigation disabled onValueChange={onValueChange}>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
        </BottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'Home' })).toBeDisabled();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('disables one destination on its own', async () => {
      const screen = await render(
        <BottomNavigation>
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search" disabled>
            Search
          </BottomNavigationItem>
        </BottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
      await expect.element(screen.getByRole('button', { name: 'Home' })).toBeEnabled();
    });
  });

  describe('labels', () => {
    it('draws every name by default', async () => {
      const screen = await render(
        <BottomNavigation value="home">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      expect(screen.getByText('Search').element()).not.toHaveClass('size-px');
    });

    // Undrawn is not unsaid: the name a hidden label carried is what gives the
    // glyph beside it an accessible name at all.
    it('keeps an undrawn name in the document, so the item still has one', async () => {
      const screen = await render(
        <BottomNavigation value="home" labels="none">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );

      await expect.element(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
      expect(screen.getByText('Search').element()).toHaveClass('size-px');
    });

    // The undrawn names were clipped to a pixel and took no line, so each glyph
    // moved down as the selection left its item and up as it arrived.
    it('draws only the current one when it is told to, keeping every line', async () => {
      const screen = await render(
        <BottomNavigation value="home" labels="selected">
          <BottomNavigationItem value="home">Home</BottomNavigationItem>
          <BottomNavigationItem value="search">Search</BottomNavigationItem>
        </BottomNavigation>
      );
      const search = screen.getByText('Search').element();

      expect(screen.getByText('Home').element()).not.toHaveClass('opacity-0');
      expect(search).not.toHaveClass('size-px');
      expect(search).toHaveClass('opacity-0');
      await expect.element(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    });
  });
});
