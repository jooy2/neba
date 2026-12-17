import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink } from 'neba';

function Nav(props: React.ComponentProps<typeof NavigationMenu>) {
  return (
    <NavigationMenu aria-label="Main" {...props}>
      <NavigationMenuItem label="Product" value="product">
        <NavigationMenuLink href="/analytics" title="Analytics" description="Every number." />
        <NavigationMenuLink href="/pipelines" title="Pipelines" />
      </NavigationMenuItem>
      <NavigationMenuItem label="Pricing" href="/pricing" />
      <NavigationMenuItem label="Docs" value="docs" disabled>
        <NavigationMenuLink href="/guide" title="Guide" />
      </NavigationMenuItem>
    </NavigationMenu>
  );
}

describe('NavigationMenu', () => {
  describe('rendering', () => {
    it('renders a nav of items', async () => {
      const screen = await render(<Nav />);

      await expect.element(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
      await expect.element(screen.getByRole('button', { name: /Product/ })).toBeInTheDocument();
    });

    // The whole reason this is not a Menu: a destination has to be a link.
    it('renders an item with an href as a real link', async () => {
      const screen = await render(<Nav />);
      const link = screen.getByRole('link', { name: 'Pricing' });

      await expect.element(link).toHaveAttribute('href', '/pricing');
      expect(link.element().tagName).toBe('A');
    });

    // An address from a CMS row was not written by the page's author, and
    // React 18 writes a `javascript:` URL as it is.
    it('writes no href with a scheme that runs script', async () => {
      const screen = await render(
        <NavigationMenu>
          <NavigationMenuItem label="Pricing" href="javascript:alert(1)" />
          <NavigationMenuItem label="Product" value="product">
            <NavigationMenuLink href="javascript:alert(1)" title="Status" />
          </NavigationMenuItem>
        </NavigationMenu>
      );

      await expect.element(screen.getByText('Pricing')).toBeInTheDocument();
      expect(screen.getByText('Pricing').element().closest('[href]')).toBeNull();

      await screen.getByRole('button', { name: /Product/ }).click();
      await expect.element(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('Status').element().closest('[href]')).toBeNull();
    });

    // The same promise TextLink and a Menu row make: a link that lets a caller
    // choose where it opens can hand the new page a `window.opener` and a
    // `Referer` naming this one.
    it('closes window.opener on an item that opens elsewhere', async () => {
      const screen = await render(
        <NavigationMenu>
          <NavigationMenuItem label="Docs" href="https://example.com" target="_blank" />
        </NavigationMenu>
      );

      const link = screen.getByRole('link', { name: 'Docs (opens in a new tab)' });

      await expect.element(link).toBeInTheDocument();
      expect(link.element().getAttribute('rel')?.split(' ').sort()).toEqual([
        'noopener',
        'noreferrer'
      ]);
    });

    it('closes window.opener on a panel link that opens elsewhere', async () => {
      const screen = await render(
        <NavigationMenu>
          <NavigationMenuItem label="Product" value="product">
            <NavigationMenuLink
              href="https://example.com"
              title="Status"
              target="_blank"
              rel="nofollow"
            />
          </NavigationMenuItem>
        </NavigationMenu>
      );

      await screen.getByRole('button', { name: /Product/ }).click();

      const link = screen.getByRole('link', { name: /Status/ });

      await expect.element(link).toBeInTheDocument();
      expect(link.element().textContent).toMatch(/\(opens in a new tab\)$/);
      expect(link.element().getAttribute('rel')?.split(' ').sort()).toEqual([
        'nofollow',
        'noopener',
        'noreferrer'
      ]);
    });

    it('stops being a link while a link item is disabled', async () => {
      const screen = await render(
        <NavigationMenu aria-label="Main">
          <NavigationMenuItem label="Pricing" href="/pricing" disabled />
        </NavigationMenu>
      );

      await expect.element(screen.getByText('Pricing')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Pricing' }).query()).toBeNull();
      expect(
        screen.getByText('Pricing').element().closest('[aria-disabled="true"]')
      ).not.toBeNull();
    });

    // The item became a trigger and the href went nowhere, with nothing on the
    // screen to say so.
    it('warns, in development, about an item with both an href and a panel', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        const screen = await render(
          <NavigationMenu aria-label="Main">
            <NavigationMenuItem label="Product" href="/product">
              <NavigationMenuLink href="/analytics" title="Analytics" />
            </NavigationMenuItem>
          </NavigationMenu>
        );

        await expect.element(screen.getByRole('button', { name: /Product/ })).toBeInTheDocument();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(String(warn.mock.calls[0][0])).toContain('href="/product"');
      } finally {
        warn.mockRestore();
      }
    });

    it('says nothing about an item that is only a link or only a panel', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        const screen = await render(<Nav />);

        await expect.element(screen.getByRole('link', { name: 'Pricing' })).toBeInTheDocument();
        expect(warn).not.toHaveBeenCalled();
      } finally {
        warn.mockRestore();
      }
    });

    it('opens no panel until an item is asked', async () => {
      const screen = await render(<Nav />);

      await expect.element(screen.getByRole('button', { name: /Product/ })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Analytics/ }).query()).toBeNull();
    });

    // A link that exists only once a pointer rests on the row is not in a server
    // render, and a crawler never follows it.
    it('writes the panel links into a server render, hidden', async () => {
      const html = renderToString(<Nav />);

      expect(html).toContain('href="/analytics"');
      expect(html).toContain('href="/pipelines"');
    });

    it('keeps the panel links in the document before the panel opens', async () => {
      const screen = await render(<Nav />);
      const link = screen.container.querySelector('a[href="/analytics"]');

      expect(link).not.toBeNull();
      expect(link).not.toBeVisible();
    });

    it('creates the panel only on opening when it is not kept mounted', async () => {
      const screen = await render(
        <NavigationMenu aria-label="Main">
          <NavigationMenuItem label="Product" value="product" keepMounted={false}>
            <NavigationMenuLink href="/analytics" title="Analytics" />
          </NavigationMenuItem>
        </NavigationMenu>
      );

      await expect.element(screen.getByRole('button', { name: /Product/ })).toBeInTheDocument();
      expect(screen.container.querySelector('a[href="/analytics"]')).toBeNull();
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(<Nav className="my-own-class" />);

      expect(screen.getByRole('navigation').element()).toHaveClass('my-own-class');
    });
  });

  describe('behaviour', () => {
    it('opens the panel behind an item', async () => {
      const screen = await render(<Nav />);

      await screen.getByRole('button', { name: /Product/ }).click();

      await expect
        .element(screen.getByRole('link', { name: /Analytics/ }))
        .toHaveAttribute('href', '/analytics');
    });

    it('reports which item is open', async () => {
      const onValueChange = vi.fn();
      const screen = await render(<Nav onValueChange={onValueChange} />);

      await screen.getByRole('button', { name: /Product/ }).click();
      await expect.element(screen.getByRole('link', { name: /Analytics/ })).toBeInTheDocument();

      expect(onValueChange).toHaveBeenCalledWith('product');
    });

    it('honours a controlled value', async () => {
      const screen = await render(<Nav value="product" onValueChange={() => {}} />);

      await expect.element(screen.getByRole('link', { name: /Analytics/ })).toBeInTheDocument();
    });

    it('leaves a disabled item unopenable', async () => {
      const screen = await render(<Nav />);
      const docs = screen.getByRole('button', { name: /Docs/ });

      await expect.element(docs).toBeDisabled();

      await docs.click({ force: true });

      expect(screen.getByRole('link', { name: 'Guide' }).query()).toBeNull();
    });
  });

  describe('shared props', () => {
    it('sets the size once for every item', async () => {
      const screen = await render(<Nav size="lg" />);

      expect(screen.getByRole('button', { name: /Product/ }).element()).toHaveClass('h-10');
      expect(screen.getByRole('link', { name: 'Pricing' }).element()).toHaveClass('h-10');
    });

    it('maps color onto the surface slots', async () => {
      const screen = await render(<Nav color="success" />);
      const element = screen.getByRole('navigation').element() as HTMLElement;

      expect(element.style.getPropertyValue('--n-line')).toBe('var(--neba-success-line)');
    });

    // The panel is portalled to the end of the document, so a slot declared
    // only on the Root reaches nothing: `bg-(--n-panel-press)` paints nothing
    // and the sheet opens clear, with the page readable straight through it.
    it('maps color onto the portalled panel too', async () => {
      const screen = await render(<Nav color="success" />);

      await screen.getByRole('button', { name: /Product/ }).click();

      const link = screen.getByRole('link', { name: /Analytics/ });

      await expect.element(link).toBeInTheDocument();

      const panel = link.element().closest('.neba-portal')?.firstElementChild as HTMLElement;

      expect(panel.style.getPropertyValue('--n-panel-press')).toBe('var(--neba-panel-press)');
      expect(panel.style.getPropertyValue('--n-line')).toBe('var(--neba-success-line)');
    });

    it('turns the row on its side when vertical', async () => {
      const screen = await render(<Nav orientation="vertical" />);
      const list = screen.getByRole('button', { name: /Product/ }).element().parentElement
        ?.parentElement as HTMLElement;

      expect(list).toHaveClass('flex-col');
    });

    // The panel hung below the item and covered the next one down.
    it('opens a panel beside a vertical rail', async () => {
      const screen = await render(<Nav orientation="vertical" />);
      const trigger = screen.getByRole('button', { name: /Product/ });

      await trigger.click();

      const link = screen.getByRole('link', { name: /Analytics/ });

      await expect.element(link).toBeVisible();
      await expect
        .poll(() => link.element().getBoundingClientRect().left)
        .toBeGreaterThanOrEqual(trigger.element().getBoundingClientRect().right);
    });
  });
});
