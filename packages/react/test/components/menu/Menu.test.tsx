import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import {
  NebaProvider,
  Button,
  ContextMenu,
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  Tooltip
} from 'neba';

describe('Menu', () => {
  describe('rendering', () => {
    it('renders nothing until it is open', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      expect(screen.getByRole('menu').query()).toBeNull();
      await expect.element(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument();
    });

    it('renders a menu of its rows when open', async () => {
      const screen = await render(
        <Menu defaultOpen trigger={<Button>Actions</Button>}>
          <MenuItem>Rename</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </Menu>
      );

      await expect.element(screen.getByRole('menu')).toBeInTheDocument();
      expect(screen.getByRole('menuitem').elements()).toHaveLength(2);
    });

    it('opens when the trigger is pressed', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();

      await expect.element(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    });

    it('renders without a trigger, for a menu something else opens', async () => {
      const screen = await render(
        <Menu open>
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      await expect.element(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
      // Asked by tag, not by role: an open Base UI popup lays focus guards
      // around itself, and under WebKit with VoiceOver those guards take
      // `role="button"` so the virtual cursor trips the focus trap. The
      // trigger is the only real `<button>` either way.
      expect(screen.container.querySelector('button')).toBeNull();
    });

    it('reflects a changed label on re-render', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem>Before</MenuItem>
        </Menu>
      );

      await screen.rerender(
        <Menu defaultOpen>
          <MenuItem>After</MenuItem>
        </Menu>
      );

      await expect.element(screen.getByRole('menuitem', { name: 'After' })).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });
  });

  describe('rows', () => {
    it('calls the handler when a row is picked', async () => {
      const onClick = vi.fn();
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem onClick={onClick}>Rename</MenuItem>
        </Menu>
      );

      await screen.getByRole('menuitem', { name: 'Rename' }).click();

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    // A menu of links that are not links cannot be opened in a new tab, cannot
    // be copied, and tells a screen reader the wrong thing about every one.
    it('becomes a real link when it is given an href', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem href="#settings">Settings</MenuItem>
        </Menu>
      );

      const item = screen.getByRole('menuitem', { name: 'Settings' }).element();
      expect(item.tagName).toBe('A');
      expect(item).toHaveAttribute('href', '#settings');
    });

    // An address from a CMS row or a chat preview was not written by the
    // page's author, and React 18 writes a `javascript:` URL as it is.
    it('writes no href with a scheme that runs script', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem href="javascript:alert(1)">Settings</MenuItem>
        </Menu>
      );

      const item = screen.getByRole('menuitem', { name: 'Settings' }).element();

      expect(item.tagName).not.toBe('A');
      expect(item).not.toHaveAttribute('href');
    });

    it('stops being a link while it is disabled', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem href="#billing" disabled>
            Billing
          </MenuItem>
        </Menu>
      );

      const item = screen.getByRole('menuitem', { name: 'Billing' }).element();

      expect(item.tagName).not.toBe('A');
      expect(item).not.toHaveAttribute('href');
      expect(item).toHaveAttribute('aria-disabled', 'true');
    });

    // The same promise TextLink makes, because a row that lets a caller choose
    // where it opens is a row that can hand the new page a `window.opener` and
    // a `Referer` naming this one.
    it('closes window.opener on a row that opens elsewhere', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem href="https://example.com" target="_blank">
            Docs
          </MenuItem>
        </Menu>
      );

      const rel = screen
        .getByRole('menuitem', { name: 'Docs (opens in a new tab)' })
        .element()
        .getAttribute('rel');

      expect(rel?.split(' ').sort()).toEqual(['noopener', 'noreferrer']);
    });

    it('keeps a rel the caller wrote beside the two it adds', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem href="https://example.com" target="_blank" rel="nofollow">
            Docs
          </MenuItem>
        </Menu>
      );

      const rel = screen
        .getByRole('menuitem', { name: 'Docs (opens in a new tab)' })
        .element()
        .getAttribute('rel');

      expect(rel?.split(' ').sort()).toEqual(['nofollow', 'noopener', 'noreferrer']);
    });

    it('leaves a rel alone on a row that stays in the tab', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem href="/docs" rel="nofollow">
            Docs
          </MenuItem>
        </Menu>
      );

      expect(screen.getByRole('menuitem', { name: 'Docs' }).element()).toHaveAttribute(
        'rel',
        'nofollow'
      );
    });

    it('marks a disabled row as disabled', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem disabled>Rename</MenuItem>
        </Menu>
      );

      await expect
        .element(screen.getByRole('menuitem', { name: 'Rename' }))
        .toHaveAttribute('data-disabled');
    });

    it('does not fire a disabled row', async () => {
      const onClick = vi.fn();
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem disabled onClick={onClick}>
            Rename
          </MenuItem>
        </Menu>
      );

      await screen.getByRole('menuitem', { name: 'Rename' }).click({ force: true });

      expect(onClick).not.toHaveBeenCalled();
    });

    it('renders a shortcut and a description', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem shortcut="⌘R" description="Give it another name">
            Rename
          </MenuItem>
        </Menu>
      );

      await expect.element(screen.getByText('⌘R')).toBeInTheDocument();
      await expect.element(screen.getByText('Give it another name')).toBeInTheDocument();
    });

    it('re-points a row at its own colour family', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem color="danger">Delete</MenuItem>
        </Menu>
      );
      const item = screen.getByRole('menuitem', { name: 'Delete' }).element() as HTMLElement;

      expect(item.style.getPropertyValue('--n-accent')).toBe('var(--neba-danger-accent)');
    });

    // The slot alone is not enough: an accented row also has to *carry* the
    // accent, and stacking `text-(--n-accent)` next to the default
    // `text-(--neba-fg)` puts two utilities of equal specificity on one element
    // — which of them wins is then decided by the generated stylesheet's order,
    // not by the class attribute's. It lost, and `color` silently did nothing.
    it('carries the accent rather than the default foreground', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem color="danger">Delete</MenuItem>
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      const accented = screen.getByRole('menuitem', { name: 'Delete' }).element();
      const plain = screen.getByRole('menuitem', { name: 'Rename' }).element();

      // `on-tint` and not `accent`: a highlighted row's bed is the family's own
      // wash, and an accent on a pale copy of itself does not clear 4.5:1.
      expect(accented).toHaveClass('text-(--n-on-tint)');
      expect(accented).not.toHaveClass('text-(--neba-fg)');
      expect(plain).toHaveClass('text-(--neba-fg)');
      expect(plain).not.toHaveClass('text-(--n-on-tint)');
    });

    it('renders a group with its heading and a separator', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuGroup label="Danger">
            <MenuItem>Delete</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      await expect.element(screen.getByRole('group', { name: 'Danger' })).toBeInTheDocument();
      await expect.element(screen.getByRole('separator')).toBeInTheDocument();
    });
  });

  describe('rows that hold state', () => {
    it('ticks and unticks a checkbox row', async () => {
      const onCheckedChange = vi.fn();
      const screen = await render(
        <Menu defaultOpen>
          <MenuCheckboxItem onCheckedChange={onCheckedChange}>Show grid</MenuCheckboxItem>
        </Menu>
      );

      const item = screen.getByRole('menuitemcheckbox', { name: 'Show grid' });
      await expect.element(item).toHaveAttribute('aria-checked', 'false');

      await item.click();

      expect(onCheckedChange).toHaveBeenCalledWith(true);
      await expect.element(item).toHaveAttribute('aria-checked', 'true');
    });

    // A list of things to tick is a list you tick more than one of.
    it('keeps the menu open when a checkbox row is ticked', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuCheckboxItem>Show grid</MenuCheckboxItem>
        </Menu>
      );

      await screen.getByRole('menuitemcheckbox', { name: 'Show grid' }).click();

      await expect.element(screen.getByRole('menu')).toBeInTheDocument();
    });

    it('chooses one radio row out of a set', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <Menu defaultOpen>
          <MenuRadioGroup defaultValue="list" onValueChange={onValueChange}>
            <MenuRadioItem value="list">List</MenuRadioItem>
            <MenuRadioItem value="grid">Grid</MenuRadioItem>
          </MenuRadioGroup>
        </Menu>
      );

      await expect
        .element(screen.getByRole('menuitemradio', { name: 'List' }))
        .toHaveAttribute('aria-checked', 'true');

      await screen.getByRole('menuitemradio', { name: 'Grid' }).click();

      expect(onValueChange).toHaveBeenCalledWith('grid');
      await expect
        .element(screen.getByRole('menuitemradio', { name: 'Grid' }))
        .toHaveAttribute('aria-checked', 'true');
    });
  });

  // The popup unmounted on closing and took an uncontrolled row's state with
  // it, so every opening started the ticks over.
  describe('rows that hold state, across openings', () => {
    function View() {
      return (
        <Menu trigger={<Button>View</Button>}>
          <MenuCheckboxItem defaultChecked>Sidebar</MenuCheckboxItem>
          <MenuCheckboxItem>Terminal</MenuCheckboxItem>
          <MenuRadioGroup defaultValue="comfortable">
            <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
            <MenuRadioItem value="compact">Compact</MenuRadioItem>
          </MenuRadioGroup>
          <MenuSubmenu label="Panels">
            <MenuCheckboxItem>Outline</MenuCheckboxItem>
          </MenuSubmenu>
        </Menu>
      );
    }

    async function reopen(screen: Awaited<ReturnType<typeof render>>) {
      const trigger = screen.getByRole('button', { name: 'View' });

      await userEvent.keyboard('{Escape}');
      await expect.element(screen.getByRole('menu')).not.toBeInTheDocument();
      await trigger.click();
      await expect.element(screen.getByRole('menu')).toBeInTheDocument();
    }

    it('keeps what was ticked and chosen when the menu is opened again', async () => {
      const screen = await render(<View />);

      await screen.getByRole('button', { name: 'View' }).click();
      await screen.getByRole('menuitemcheckbox', { name: 'Sidebar' }).click();
      await screen.getByRole('menuitemcheckbox', { name: 'Terminal' }).click();
      await screen.getByRole('menuitemradio', { name: 'Compact' }).click();

      await reopen(screen);

      await expect
        .element(screen.getByRole('menuitemcheckbox', { name: 'Sidebar' }))
        .toHaveAttribute('aria-checked', 'false');
      await expect
        .element(screen.getByRole('menuitemcheckbox', { name: 'Terminal' }))
        .toHaveAttribute('aria-checked', 'true');
      await expect
        .element(screen.getByRole('menuitemradio', { name: 'Compact' }))
        .toHaveAttribute('aria-checked', 'true');
    });

    it('keeps a tick inside a submenu as well', async () => {
      const screen = await render(<View />);

      await screen.getByRole('button', { name: 'View' }).click();
      await screen.getByRole('menuitem', { name: 'Panels' }).hover();
      await screen.getByRole('menuitemcheckbox', { name: 'Outline' }).click();
      await expect
        .element(screen.getByRole('menuitemcheckbox', { name: 'Outline' }))
        .toHaveAttribute('aria-checked', 'true');

      await userEvent.keyboard('{Escape}');
      await reopen(screen);
      await screen.getByRole('menuitem', { name: 'Panels' }).hover();

      await expect
        .element(screen.getByRole('menuitemcheckbox', { name: 'Outline' }))
        .toHaveAttribute('aria-checked', 'true');
    });

    // A menu of plain rows still builds them only on opening.
    it('keeps the rows of a menu with no state of its own out of a closed menu', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem>Rename</MenuItem>
          <MenuCheckboxItem checked onCheckedChange={() => {}}>
            Pinned
          </MenuCheckboxItem>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();
      await expect.element(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');

      await expect.poll(() => document.body.textContent?.includes('Rename')).toBe(false);
    });
  });

  // These all open from a real trigger rather than with `defaultOpen`. A menu
  // that was already open when the page loaded has no anchor to be positioned
  // against, so Base UI leaves it at the origin with nothing to reach into — a
  // submenu hung off that is a submenu nobody can hover.
  describe('submenus', () => {
    // The chevron was fixed at `-rotate-90` and the popup at `side="right"`,
    // both pointing away from where an RTL submenu belongs.
    it('points the chevron and opens the submenu towards the inline end under RTL', async () => {
      const screen = await render(
        <NebaProvider direction="rtl">
          <Menu trigger={<Button>Actions</Button>}>
            <MenuSubmenu label="Share">
              <MenuItem>Copy link</MenuItem>
            </MenuSubmenu>
          </Menu>
        </NebaProvider>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();

      const row = screen.getByRole('menuitem', { name: 'Share' });

      await expect.element(row).toBeInTheDocument();

      const chevron = row.element().querySelector('svg')?.parentElement;

      expect(chevron?.className).toContain('rotate-90');
      expect(chevron?.className).not.toContain('-rotate-90');

      await row.hover();

      const item = screen.getByRole('menuitem', { name: 'Copy link' });

      await expect.element(item).toBeInTheDocument();
      expect(item.element().getBoundingClientRect().right).toBeLessThanOrEqual(
        row.element().getBoundingClientRect().left + 1
      );
    });

    it('renders the row that opens a submenu, with the submenu closed', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuSubmenu label="Share">
            <MenuItem>Copy link</MenuItem>
          </MenuSubmenu>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();

      await expect.element(screen.getByRole('menuitem', { name: 'Share' })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Copy link' }).query()).toBeNull();
    });

    // Hover, not click: Base UI's submenu trigger opens on hover and ignores
    // the mouse press entirely, which is what makes reaching diagonally into an
    // open submenu work. Clicking one is a no-op by design.
    it('opens a submenu when its row is hovered', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuSubmenu label="Share">
            <MenuItem>Copy link</MenuItem>
          </MenuSubmenu>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();
      await screen.getByRole('menuitem', { name: 'Share' }).hover();

      await expect.element(screen.getByRole('menuitem', { name: 'Copy link' })).toBeInTheDocument();
    });

    it('marks the row while its submenu is open', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuSubmenu label="Share">
            <MenuItem>Copy link</MenuItem>
          </MenuSubmenu>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();
      await screen.getByRole('menuitem', { name: 'Share' }).hover();

      await expect
        .element(screen.getByRole('menuitem', { name: 'Share' }))
        .toHaveAttribute('data-popup-open');
    });

    // Nesting is unlimited because a submenu's children are just menu rows, and
    // one of them can be another submenu. Nothing new is needed at depth two.
    it('nests a submenu inside a submenu', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuSubmenu label="Share">
            <MenuSubmenu label="Export">
              <MenuItem>As PDF</MenuItem>
            </MenuSubmenu>
          </MenuSubmenu>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();
      await screen.getByRole('menuitem', { name: 'Share' }).hover();
      await screen.getByRole('menuitem', { name: 'Export' }).hover();

      await expect.element(screen.getByRole('menuitem', { name: 'As PDF' })).toBeInTheDocument();
    });
  });

  // A menu of links whose rows exist only while it is open has no links in the
  // page a crawler renders.
  describe('keepMounted', () => {
    function Links(props: Partial<React.ComponentProps<typeof Menu>>) {
      return (
        <Menu trigger={<Button>Docs</Button>} {...props}>
          <MenuItem href="/guide">Guide</MenuItem>
          <MenuSubmenu label="More">
            <MenuItem href="/changelog">Changelog</MenuItem>
          </MenuSubmenu>
        </Menu>
      );
    }

    it('builds the rows only on opening by default', async () => {
      const screen = await render(<Links />);

      await expect.element(screen.getByRole('button', { name: 'Docs' })).toBeInTheDocument();
      expect(document.querySelector('a[href="/guide"]')).toBeNull();
    });

    it('keeps the rows of a closed menu in the document, hidden', async () => {
      const screen = await render(<Links keepMounted />);

      await expect.element(screen.getByRole('button', { name: 'Docs' })).toBeInTheDocument();
      await expect.poll(() => document.querySelector('a[href="/guide"]')).not.toBeNull();
      expect(document.querySelector('a[href="/guide"]')).not.toBeVisible();
      expect(screen.getByRole('menu').query()).toBeNull();
    });

    // A menu of links kept in the DOM that dropped the links one level down
    // would have kept half of them.
    it('keeps the rows of a closed submenu as well', async () => {
      await render(<Links keepMounted />);

      await expect.poll(() => document.querySelector('a[href="/changelog"]')).not.toBeNull();
      expect(document.querySelector('a[href="/changelog"]')).not.toBeVisible();
    });

    it('still opens and closes', async () => {
      const screen = await render(<Links keepMounted />);

      await screen.getByRole('button', { name: 'Docs' }).click();
      await expect.element(screen.getByRole('menuitem', { name: 'Guide' })).toBeVisible();

      await userEvent.keyboard('{Escape}');

      await expect.element(screen.getByRole('menuitem', { name: 'Guide' })).not.toBeInTheDocument();
      expect(document.querySelector('a[href="/guide"]')).not.toBeNull();
    });
  });

  describe('the keyboard', () => {
    /**
     * A key only reaches the menu once the popup holds focus, and Base UI moves
     * focus there in an effect after the popup mounts. Pressing before that
     * lands on whatever the trigger left behind and the menu never sees it —
     * which is what made these tests flake in WebKit. Every keyboard test waits
     * for the focus to arrive rather than for the markup.
     */
    async function menuHasFocus(screen: Awaited<ReturnType<typeof render>>) {
      await expect
        .poll(() => screen.getByRole('menu').query()?.contains(document.activeElement) ?? false)
        .toBe(true);
    }

    it('walks the rows with the arrow keys', async () => {
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem>Rename</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </Menu>
      );

      await screen.getByRole('button', { name: 'Actions' }).click();
      await menuHasFocus(screen);
      await userEvent.keyboard('{ArrowDown}');

      await expect
        .element(screen.getByRole('menuitem', { name: 'Rename' }))
        .toHaveAttribute('data-highlighted');

      await userEvent.keyboard('{ArrowDown}');

      await expect
        .element(screen.getByRole('menuitem', { name: 'Duplicate' }))
        .toHaveAttribute('data-highlighted');
    });

    it('picks the highlighted row with Enter', async () => {
      const onClick = vi.fn();
      const screen = await render(
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem onClick={onClick}>Rename</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </Menu>
      );

      // Opened from the trigger rather than with `defaultOpen`, because that is
      // what puts focus inside the popup — a menu that was open before anybody
      // pressed anything has nothing to have moved focus away from.
      await screen.getByRole('button', { name: 'Actions' }).click();
      await menuHasFocus(screen);
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('closes on Escape', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <Menu defaultOpen onOpenChange={onOpenChange}>
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      await menuHasFocus(screen);
      await userEvent.keyboard('{Escape}');

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe('what the row inherits', () => {
    it('takes its size from the menu rather than from itself', async () => {
      const screen = await render(
        <Menu defaultOpen size="xl">
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      expect(screen.getByRole('menuitem', { name: 'Rename' }).element()).toHaveClass('px-3.5');
    });

    it('takes its density from the menu', async () => {
      const screen = await render(
        <Menu defaultOpen density="compact">
          <MenuItem>Rename</MenuItem>
        </Menu>
      );

      expect(screen.getByRole('menuitem', { name: 'Rename' }).element()).toHaveClass('px-2');
    });

    it('keeps the popup undyed while colouring the edge', async () => {
      const screen = await render(
        <Menu defaultOpen color="success">
          <MenuItem>Rename</MenuItem>
        </Menu>
      );
      const popup = screen.getByRole('menu').element() as HTMLElement;

      expect(popup.style.getPropertyValue('--n-panel')).toBe('var(--neba-panel)');
      expect(popup.style.getPropertyValue('--n-line')).toBe('var(--neba-success-line)');
    });

    it('never applies a transform', async () => {
      const screen = await render(
        <Menu defaultOpen>
          <MenuItem shortcut="⌘R">Rename</MenuItem>
        </Menu>
      );

      expect(screen.getByRole('menu').element().outerHTML).not.toContain('translate');
    });
  });
});

describe('ContextMenu', () => {
  it('renders the area it wraps, with the menu closed', async () => {
    const screen = await render(
      <ContextMenu content={<MenuItem>Rename</MenuItem>}>
        <div>Right-click me</div>
      </ContextMenu>
    );

    await expect.element(screen.getByText('Right-click me')).toBeInTheDocument();
    expect(screen.getByRole('menu').query()).toBeNull();
  });

  // The trigger merges onto the child rather than wrapping it, exactly as
  // Tooltip's does: the menu costs the layout nothing, and a scroll container
  // handed to it keeps the height it was given.
  it('adds no element of its own around the area', async () => {
    const screen = await render(
      <section data-testid="outer">
        <ContextMenu content={<MenuItem>Rename</MenuItem>}>
          <div data-testid="area">Right-click me</div>
        </ContextMenu>
      </section>
    );
    const area = screen.getByTestId('area').element();

    expect(area.parentElement?.tagName).toBe('SECTION');
  });

  it('keeps its rows in the document while closed when it is asked to', async () => {
    const screen = await render(
      <ContextMenu keepMounted content={<MenuItem href="/guide">Guide</MenuItem>}>
        <div>Right-click me</div>
      </ContextMenu>
    );

    await expect.element(screen.getByText('Right-click me')).toBeInTheDocument();
    await expect.poll(() => document.querySelector('a[href="/guide"]')).not.toBeNull();
    expect(document.querySelector('a[href="/guide"]')).not.toBeVisible();
  });

  it('opens on a right-click', async () => {
    const screen = await render(
      <ContextMenu content={<MenuItem>Rename</MenuItem>}>
        <div>Right-click me</div>
      </ContextMenu>
    );

    await screen.getByText('Right-click me').click({ button: 'right' });

    await expect.element(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });

  // Both merge onto the same element, so one of the two has to be able to be
  // merged onto in turn. A `Tooltip` describes its own popup with the props it
  // is handed; this one passes them on, which is what makes it the inner.
  it('passes what it is handed on to the area rather than to the popup', async () => {
    const screen = await render(
      <ContextMenu content={<MenuItem>Rename</MenuItem>} data-outer="yes">
        <div data-testid="area">Right-click me</div>
      </ContextMenu>
    );

    expect(screen.getByTestId('area').element().getAttribute('data-outer')).toBe('yes');
  });

  // The tooltip half is what the React 18 job is for: React 18 drops a ref
  // handed to a function component, and the tooltip's is the one it hands.
  it('opens its tooltip and, on a right-click, its menu through one element', async () => {
    const screen = await render(
      <Tooltip delay={0} content="What this is">
        <ContextMenu content={<MenuItem>Rename</MenuItem>}>
          <div>Right-click me</div>
        </ContextMenu>
      </Tooltip>
    );

    await screen.getByText('Right-click me').hover();
    await expect.element(screen.getByText('What this is')).toBeVisible();

    await screen.getByText('Right-click me').click({ button: 'right' });

    await expect.element(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });

  it('hands its size down to the rows, exactly as Menu does', async () => {
    const screen = await render(
      <ContextMenu defaultOpen size="xl" content={<MenuItem>Rename</MenuItem>}>
        <div>Right-click me</div>
      </ContextMenu>
    );

    expect(screen.getByRole('menuitem', { name: 'Rename' }).element()).toHaveClass('px-3.5');
  });
});
