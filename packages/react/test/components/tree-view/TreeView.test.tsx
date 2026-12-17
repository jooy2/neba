import { Profiler } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { Button, TreeItem, TreeView } from 'neba';

/** The three-level tree most of these tests walk. */
function Sample(props: React.ComponentProps<typeof TreeView>) {
  return (
    <TreeView label="Files" {...props}>
      <TreeItem value="src" label="src">
        <TreeItem value="components" label="components">
          <TreeItem value="button" label="Button.tsx" />
        </TreeItem>
        <TreeItem value="index" label="index.ts" />
      </TreeItem>
      <TreeItem value="readme" label="README.md" />
    </TreeView>
  );
}

describe('TreeView', () => {
  describe('rendering', () => {
    it('renders a tree of treeitems', async () => {
      const screen = await render(<Sample />);

      await expect.element(screen.getByRole('tree', { name: 'Files' })).toBeInTheDocument();
      expect(screen.getByRole('treeitem').elements()).toHaveLength(2);
    });

    it('shows the branches that start open', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      await expect.element(screen.getByRole('treeitem', { name: /index\.ts/ })).toBeInTheDocument();
    });

    it('marks a row with children as expandable and a leaf as neither', async () => {
      const screen = await render(<Sample />);

      await expect
        .element(screen.getByRole('treeitem', { name: /src/ }))
        .toHaveAttribute('aria-expanded', 'false');
      expect(
        screen
          .getByRole('treeitem', { name: /README/ })
          .element()
          .getAttribute('aria-expanded')
      ).toBeNull();
    });

    it('draws the arrow on a row that has no children yet', async () => {
      const screen = await render(
        <TreeView>
          <TreeItem value="remote" label="Remote" expandable />
        </TreeView>
      );

      await expect
        .element(screen.getByRole('treeitem', { name: 'Remote' }))
        .toHaveAttribute('aria-expanded', 'false');
    });

    it('renders a row as a link when it is given an href', async () => {
      const screen = await render(
        <TreeView>
          <TreeItem value="docs" label="Docs" href="/docs" />
        </TreeView>
      );

      await expect
        .element(screen.getByRole('link', { name: 'Docs' }))
        .toHaveAttribute('href', '/docs');
    });

    it('reflects a changed label on re-render', async () => {
      const screen = await render(
        <TreeView>
          <TreeItem value="a" label="Before" />
        </TreeView>
      );

      await screen.rerender(
        <TreeView>
          <TreeItem value="a" label="After" />
        </TreeView>
      );

      await expect.element(screen.getByRole('treeitem', { name: 'After' })).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(
        <TreeView className="my-own-class">
          <TreeItem value="a" label="One" className="my-row-class" />
        </TreeView>
      );

      expect(screen.container.querySelector('.my-own-class')).not.toBeNull();
      expect(screen.container.querySelector('.my-row-class')).not.toBeNull();
    });
  });

  describe('opening and shutting', () => {
    // The press handler is on the `<li>`, which holds the branch too, so a
    // click in the branch's indent shut the parent and chose it.
    it('leaves the parent alone for a click in its branch rather than its row', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(
        <Sample defaultExpanded={['src']} onSelectedChange={onSelectedChange} />
      );

      await expect.element(screen.getByText('index.ts')).toBeInTheDocument();

      const branch = screen.container.querySelector('[role="group"]') as HTMLElement;

      branch.click();

      await expect.element(screen.getByText('index.ts')).toBeVisible();
      expect(
        screen.getByRole('treeitem', { name: 'src', exact: false }).first().element()
      ).toHaveAttribute('aria-expanded', 'true');
      expect(onSelectedChange).not.toHaveBeenCalled();
    });

    it('opens a branch when its row is pressed', async () => {
      const screen = await render(<Sample />);
      const row = screen.getByRole('treeitem', { name: /src/ });

      // The label rather than the row: a click on the row's own box would land
      // on the disclosure arrow as often as not, and the arrow is a target of
      // its own with different behaviour.
      await screen.getByText('src').click();

      await expect.element(row).toHaveAttribute('aria-expanded', 'true');
      await expect.element(screen.getByRole('treeitem', { name: /index\.ts/ })).toBeInTheDocument();
    });

    it('reports which branches are open', async () => {
      const onExpandedChange = vi.fn();
      const screen = await render(<Sample onExpandedChange={onExpandedChange} />);

      await screen.getByText('src').click();

      expect(onExpandedChange).toHaveBeenCalledWith(['src']);
    });

    /*
     * Off the page for good, not hidden. It is held for as long as the collapse
     * runs — no test loads CSS, so here that is no time at all — and then it
     * goes, which is what keeps a shut branch out of the document order the
     * arrow keys read.
     */
    it('takes a shut branch off the page rather than hiding it', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      await screen.getByText('src').click();

      expect(screen.getByRole('treeitem', { name: /index\.ts/ }).query()).toBeNull();
    });

    // While it shuts, the branch is still in the document, and nothing kept a
    // screen reader from walking into it — for good, if it shut while the
    // tree was not displayed and no transition ever ended.
    it('takes a shutting branch out of reach while it goes', async () => {
      const slow = document.createElement('style');

      // Only here: no component test loads the stylesheet, so a collapse takes
      // no time and the branch is gone before it can be looked at.
      slow.textContent = 'div:has(> [role="group"]) { transition: grid-template-rows 10s; }';
      document.head.append(slow);

      try {
        const screen = await render(<Sample defaultExpanded={['src']} />);

        await screen.getByText('src').click();

        const track = screen.container.querySelector('[data-closing]');

        expect(track).not.toBeNull();
        expect(track).toHaveAttribute('inert');
      } finally {
        slow.remove();
      }
    });

    /**
     * A branch used to be there on one frame and gone on the next, which on a
     * tree deep enough to need one is the whole page jumping. It opens at a
     * height now, the way an Accordion's panel does — a grid row from `0fr` to
     * `1fr`, so nothing has to be measured and a nested branch opening inside
     * this one is carried by the same track.
     */
    it('opens and shuts a branch at a height', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      const group = screen.container.querySelector('[role="group"]') as HTMLElement;
      const track = group.parentElement as HTMLElement;

      expect(track.className).toContain('transition:grid-template-rows');
      expect(track).toHaveClass('[grid-template-rows:1fr]');
      // The clipped half of the pair. Without it the rows are drawn at full
      // height inside a track that says they are not.
      expect(group).toHaveClass('overflow-hidden');
      expect(group).toHaveClass('min-h-0');
    });

    // The handlers are read when a row is pressed rather than captured when the
    // tree last rebuilt its context, so the one reported to is the latest.
    it('reports to the handler it was most recently given', async () => {
      const first = vi.fn();
      const second = vi.fn();
      const screen = await render(<Sample onExpandedChange={first} onSelectedChange={first} />);

      await screen.rerender(<Sample onExpandedChange={second} onSelectedChange={second} />);
      await screen.getByText('src').click();

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledWith(['src']);
    });

    it('opens a row that cannot be chosen without choosing it', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(
        <TreeView label="Files" onSelectedChange={onSelectedChange}>
          <TreeItem value="src" label="src" selectable={false}>
            <TreeItem value="index" label="index.ts" />
          </TreeItem>
        </TreeView>
      );

      await screen.getByText('src').click();

      await expect.element(screen.getByText('index.ts')).toBeInTheDocument();
      expect(onSelectedChange).not.toHaveBeenCalled();
      expect(screen.getByRole('treeitem', { name: /src/ }).element()).not.toHaveAttribute(
        'aria-selected'
      );
    });

    it('stays shut when the caller controls it and does not answer', async () => {
      const screen = await render(<Sample expanded={[]} />);

      await screen.getByText('src').click();

      await expect
        .element(screen.getByRole('treeitem', { name: /src/ }))
        .toHaveAttribute('aria-expanded', 'false');
    });
  });

  // A tree that is navigation has its links in a crawler's index only if a shut
  // branch is in the server render.
  describe('keepMounted', () => {
    function Docs(props: React.ComponentProps<typeof TreeView>) {
      return (
        <TreeView label="Docs" {...props}>
          <TreeItem value="guide" label="Guide" href="/guide">
            <TreeItem value="install" label="Installation" href="/guide/install" />
            <TreeItem value="theming" label="Theming" href="/guide/theming" />
          </TreeItem>
          <TreeItem value="faq" label="FAQ" href="/faq" />
        </TreeView>
      );
    }

    /** The track a branch opens on, found from a row inside it. */
    function trackOf(screen: Awaited<ReturnType<typeof render>>, label: string) {
      return screen.getByText(label).element().closest('[role="group"]')?.parentElement ?? null;
    }

    it('leaves a shut branch out of a server render by default', () => {
      const html = renderToString(<Docs />);

      expect(html).toContain('href="/guide"');
      expect(html).not.toContain('href="/guide/install"');
    });

    it('writes the links of a shut branch into a server render when it is on', () => {
      const html = renderToString(<Docs keepMounted />);

      expect(html).toContain('href="/guide/install"');
      expect(html).toContain('href="/guide/theming"');
    });

    it('holds a shut branch in the document, inert and out of the walk', async () => {
      const screen = await render(<Docs keepMounted />);
      const track = trackOf(screen, 'Installation');

      await expect
        .element(screen.getByRole('treeitem', { name: /^Guide/ }))
        .toHaveAttribute('aria-expanded', 'false');
      expect(track).toHaveAttribute('inert');
      expect(track).toHaveAttribute('data-closing');
    });

    // By the arrow keys rather than a press: the rows here are links, and a
    // press on one would follow it out of the test page.
    it('opens and shuts the kept branch in place', async () => {
      const screen = await render(<Docs keepMounted />);
      const row = screen.getByRole('treeitem', { name: /^Guide/ });

      row.element().focus();
      await expect
        .poll(() => document.activeElement?.getAttribute('data-neba-value'))
        .toBe('guide');
      await userEvent.keyboard('{ArrowRight}');

      await expect.element(row).toHaveAttribute('aria-expanded', 'true');
      await expect.poll(() => trackOf(screen, 'Installation')?.hasAttribute('inert')).toBe(false);

      await userEvent.keyboard('{ArrowLeft}');

      await expect.element(row).toHaveAttribute('aria-expanded', 'false');
      await expect.poll(() => trackOf(screen, 'Installation')?.hasAttribute('inert')).toBe(true);
      expect(screen.getByText('Installation').query()).not.toBeNull();
    });

    // The next row was taken for the first child, so an open branch whose
    // children had not arrived sent the focus on to its sibling.
    it('stays on an open branch that has no children yet', async () => {
      const screen = await render(
        <TreeView defaultExpanded={['remote']}>
          <TreeItem value="remote" label="Remote" expandable />
          <TreeItem value="local" label="Local" />
        </TreeView>
      );
      const row = screen.getByRole('treeitem', { name: 'Remote' });

      await expect.element(row).toHaveAttribute('aria-expanded', 'true');
      row.element().focus();
      await expect
        .poll(() => document.activeElement?.getAttribute('data-neba-value'))
        .toBe('remote');
      await userEvent.keyboard('{ArrowRight}');

      expect(document.activeElement?.getAttribute('data-neba-value')).toBe('remote');
    });

    it('steps over the rows of a shut branch with the arrow keys', async () => {
      const screen = await render(<Docs keepMounted />);

      await screen
        .getByRole('treeitem', { name: /^Guide/ })
        .element()
        .focus();
      await expect
        .poll(() => document.activeElement?.getAttribute('data-neba-value'))
        .toBe('guide');

      await userEvent.keyboard('{ArrowDown}');

      await expect.poll(() => document.activeElement?.getAttribute('data-neba-value')).toBe('faq');
    });

    it('keeps the tab stop off the rows of a shut branch', async () => {
      const screen = await render(<Docs keepMounted />);

      await expect
        .poll(() =>
          Array.from(screen.container.querySelectorAll('[role="treeitem"][tabindex="0"]')).map(
            (row) => row.getAttribute('data-neba-value')
          )
        )
        .toEqual(['guide']);
    });
  });

  describe('choosing', () => {
    it('marks the row that was pressed', async () => {
      const screen = await render(<Sample />);
      const row = screen.getByRole('treeitem', { name: /README/ });

      await row.click();

      await expect.element(row).toHaveAttribute('aria-selected', 'true');
    });

    it('reports the chosen row', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(<Sample onSelectedChange={onSelectedChange} />);

      await screen.getByRole('treeitem', { name: /README/ }).click();

      expect(onSelectedChange).toHaveBeenCalledWith(['readme']);
    });

    // Single select replaces; that is the difference between the two modes, and
    // it is the one a caller is most likely to get wrong by hand.
    it('replaces the chosen row when only one may be chosen', async () => {
      const screen = await render(<Sample defaultSelected={['src']} />);

      await screen.getByRole('treeitem', { name: /README/ }).click();

      expect(
        screen.getByRole('treeitem', { name: /^src/ }).element().getAttribute('aria-selected')
      ).toBeNull();
      await expect
        .element(screen.getByRole('treeitem', { name: /README/ }))
        .toHaveAttribute('aria-selected', 'true');
    });

    it('adds to the chosen rows when multiple is set', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(
        <Sample multiple defaultSelected={['src']} onSelectedChange={onSelectedChange} />
      );

      await screen.getByRole('treeitem', { name: /README/ }).click();

      expect(onSelectedChange).toHaveBeenCalledWith(['src', 'readme']);
    });

    it('says out loud that more than one row may be chosen', async () => {
      const screen = await render(<Sample multiple />);

      await expect
        .element(screen.getByRole('tree'))
        .toHaveAttribute('aria-multiselectable', 'true');
    });

    it('does not answer a disabled row', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(
        <TreeView onSelectedChange={onSelectedChange}>
          <TreeItem value="a" label="Locked" disabled />
        </TreeView>
      );

      // `force`, because the row says `aria-disabled` and the driver will not
      // press something that says it is unavailable — which is the point being
      // tested: a caller's own code could still get a click through.
      await screen.getByRole('treeitem', { name: 'Locked' }).click({ force: true });

      expect(onSelectedChange).not.toHaveBeenCalled();
    });
  });

  describe('the keyboard', () => {
    /** The tree hands its tab stop out in an effect, so wait for it to land. */
    async function treeHasFocus(screen: Awaited<ReturnType<typeof render>>) {
      await expect
        .poll(() => screen.getByRole('tree').query()?.contains(document.activeElement) ?? false)
        .toBe(true);
    }

    it('starts the tab stop on the chosen row when one is showing', async () => {
      const screen = await render(<Sample defaultSelected={['readme']} />);

      await expect
        .poll(() =>
          screen.container
            .querySelector('[role="treeitem"][tabindex="0"]')
            ?.getAttribute('data-neba-value')
        )
        .toBe('readme');
    });

    // The stop was given out by an effect after the first render, which drew
    // every row a second time after each mount and each hydration, and left
    // the server's HTML with no way into the tree from the keyboard.
    it('gives the first row the tab stop in the render that draws it', async () => {
      let commits = 0;
      const screen = await render(
        <Profiler id="tree" onRender={() => (commits += 1)}>
          <Sample defaultExpanded={['src']} />
        </Profiler>
      );

      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(commits).toBe(1);
      expect(
        screen.container
          .querySelector('[role="treeitem"][tabindex="0"]')
          ?.getAttribute('data-neba-value')
      ).toBe('src');
    });

    it('writes the tab stop into the server HTML, and hydrates without drawing again', async () => {
      let commits = 0;
      const element = (
        <Profiler id="tree" onRender={() => (commits += 1)}>
          <Sample defaultExpanded={['src']} />
        </Profiler>
      );
      const html = renderToString(element);
      const host = document.createElement('div');
      const recoverable: unknown[] = [];

      host.innerHTML = html;

      expect(
        Array.from(host.querySelectorAll('[role="treeitem"][tabindex="0"]')).map((row) =>
          row.getAttribute('data-neba-value')
        )
      ).toEqual(['src']);

      document.body.append(host);
      commits = 0;

      const root = hydrateRoot(host, element, {
        onRecoverableError: (error) => recoverable.push(error)
      });

      try {
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(recoverable).toEqual([]);
        expect(commits).toBe(1);
      } finally {
        root.unmount();
        host.remove();
      }
    });

    it('holds exactly one tab stop however many rows there are', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      const stops = screen
        .getByRole('treeitem')
        .elements()
        .filter((row) => row.getAttribute('tabindex') === '0');

      expect(stops).toHaveLength(1);
    });

    // The tab stop cannot stay on a row that has gone. It is checked against
    // the rows that registered themselves rather than by querying the tree, so
    // the case that matters is a branch shutting under the stop — and it is
    // shut from outside here, so nothing else is moving the stop as a side
    // effect of the press that did it.
    it('moves the tab stop off a row a shut branch took away', async () => {
      const stop = () =>
        screen
          .getByRole('treeitem')
          .elements()
          .filter((row) => row.getAttribute('tabindex') === '0')
          .map((row) => row.getAttribute('data-neba-value'));

      const screen = await render(<Sample expanded={['src', 'components']} />);

      await screen
        .getByRole('treeitem', { name: /^components/ })
        .element()
        .focus();
      await treeHasFocus(screen);
      await userEvent.keyboard('{ArrowDown}');

      await expect.poll(stop).toEqual(['button']);

      await screen.rerender(<Sample expanded={[]} />);

      await expect.poll(stop).toEqual(['src']);
      expect(screen.getByRole('treeitem', { name: /Button\.tsx/ }).query()).toBeNull();
    });

    it('walks the visible rows with the arrow keys', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      await screen.getByRole('treeitem', { name: /^src/ }).element().focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('{ArrowDown}');
      await expect
        .poll(() => document.activeElement?.getAttribute('data-neba-value'))
        .toBe('components');

      await userEvent.keyboard('{ArrowUp}');
      await expect.poll(() => document.activeElement?.getAttribute('data-neba-value')).toBe('src');
    });

    it('moves to the next row whose label starts with a typed character', async () => {
      const screen = await render(
        <TreeView label="Fruit">
          <TreeItem value="apple" label="Apple" />
          <TreeItem value="banana" label="Banana" />
          <TreeItem value="cherry" label="Cherry" />
          <TreeItem value="blueberry" label="Blueberry" />
        </TreeView>
      );
      const focused = () => document.activeElement?.getAttribute('data-neba-value');

      await screen.getByRole('treeitem', { name: 'Apple' }).element().focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('b');
      await expect.poll(focused).toBe('banana');

      await userEvent.keyboard('B');
      await expect.poll(focused).toBe('blueberry');

      // Round past the end to the first match again.
      await userEvent.keyboard('b');
      await expect.poll(focused).toBe('banana');

      // A character no label starts with leaves the focus where it is.
      await userEvent.keyboard('z');
      await expect.poll(focused).toBe('banana');
    });

    it('opens a shut branch with the forward arrow and steps into an open one', async () => {
      const screen = await render(<Sample />);

      await screen.getByRole('treeitem', { name: /^src/ }).element().focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('{ArrowRight}');
      await expect
        .element(screen.getByRole('treeitem', { name: /^src/ }))
        .toHaveAttribute('aria-expanded', 'true');

      await userEvent.keyboard('{ArrowRight}');
      await expect
        .poll(() => document.activeElement?.getAttribute('data-neba-value'))
        .toBe('components');
    });

    // Walking a tree is not picking things out of it: the arrows open and shut,
    // and Enter is what chooses.
    it('opens with the forward arrow without choosing the row', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(<Sample onSelectedChange={onSelectedChange} />);

      await screen.getByRole('treeitem', { name: /^src/ }).element().focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('{ArrowRight}');

      await expect
        .element(screen.getByRole('treeitem', { name: /^src/ }))
        .toHaveAttribute('aria-expanded', 'true');
      expect(onSelectedChange).not.toHaveBeenCalled();
    });

    it('shuts an open branch with the back arrow and climbs out of a leaf', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      await screen
        .getByRole('treeitem', { name: /index\.ts/ })
        .element()
        .focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('{ArrowLeft}');
      await expect.poll(() => document.activeElement?.getAttribute('data-neba-value')).toBe('src');

      await userEvent.keyboard('{ArrowLeft}');
      await expect
        .element(screen.getByRole('treeitem', { name: /^src/ }))
        .toHaveAttribute('aria-expanded', 'false');
    });

    it('jumps to the ends with Home and End', async () => {
      const screen = await render(<Sample defaultExpanded={['src']} />);

      await screen.getByRole('treeitem', { name: /^src/ }).element().focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('{End}');
      await expect
        .poll(() => document.activeElement?.getAttribute('data-neba-value'))
        .toBe('readme');

      await userEvent.keyboard('{Home}');
      await expect.poll(() => document.activeElement?.getAttribute('data-neba-value')).toBe('src');
    });

    it('chooses the focused row with Enter', async () => {
      const onSelectedChange = vi.fn();
      const screen = await render(<Sample onSelectedChange={onSelectedChange} />);

      await screen
        .getByRole('treeitem', { name: /README/ })
        .element()
        .focus();
      await treeHasFocus(screen);

      await userEvent.keyboard('{Enter}');

      expect(onSelectedChange).toHaveBeenCalledWith(['readme']);
    });
  });

  describe('a tree that chooses several', () => {
    it('says which rows are not chosen as well as which are', async () => {
      const screen = await render(<Sample multiple defaultSelected={['readme']} />);

      await expect
        .element(screen.getByRole('treeitem', { name: /README/ }))
        .toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('treeitem', { name: /src/ }).element()).toHaveAttribute(
        'aria-selected',
        'false'
      );
    });
  });

  describe('the row', () => {
    it('puts an action outside the pressable area', async () => {
      const onSelectedChange = vi.fn();
      const onAction = vi.fn();
      const screen = await render(
        <TreeView onSelectedChange={onSelectedChange}>
          <TreeItem
            value="a"
            label="Report"
            action={
              <Button size="xs" onClick={onAction}>
                Share
              </Button>
            }
          />
        </TreeView>
      );

      await screen.getByRole('button', { name: 'Share' }).click();

      expect(onAction).toHaveBeenCalledTimes(1);
      expect(onSelectedChange).not.toHaveBeenCalled();
    });

    // The row holds the focus while the tree is walked, so a key pressed on a
    // button inside it is that button's, and the tree must not take it.
    it('leaves Enter on an action to the action', async () => {
      const onSelectedChange = vi.fn();
      const onAction = vi.fn();
      const screen = await render(
        <TreeView onSelectedChange={onSelectedChange}>
          <TreeItem
            value="a"
            label="Report"
            action={
              <Button size="xs" onClick={onAction}>
                Share
              </Button>
            }
          />
        </TreeView>
      );

      screen.getByRole('button', { name: 'Share' }).element().focus();
      await userEvent.keyboard('{Enter}');

      expect(onAction).toHaveBeenCalledTimes(1);
      expect(onSelectedChange).not.toHaveBeenCalled();
    });

    it('follows a row that is a link when Enter is pressed on it', async () => {
      const followed = vi.fn((event: MouseEvent) => event.preventDefault());
      const screen = await render(
        <TreeView label="Docs">
          <TreeItem value="guide" label="Guide" href="#guide" />
        </TreeView>
      );
      const row = screen.getByRole('treeitem', { name: /Guide/ }).element() as HTMLElement;

      row.querySelector('a')!.addEventListener('click', followed);
      row.focus();
      await userEvent.keyboard('{Enter}');

      expect(followed).toHaveBeenCalledTimes(1);
    });

    it('fires the row handler before it opens', async () => {
      const onClick = vi.fn();
      const screen = await render(
        <TreeView>
          <TreeItem value="a" label="src" onClick={onClick}>
            <TreeItem value="b" label="index.ts" />
          </TreeItem>
        </TreeView>
      );

      await screen.getByText('src').click();

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
