/**
 * The ring a focused TreeView item draws.
 *
 * The focus is on the `<li>`, which holds the whole branch below its row, so
 * the ring is drawn on the row instead. A group variant reached every row in
 * the branch as well, and a focused open folder ringed each file inside it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { TreeItem, TreeView } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(() => {
  sheet.remove();
});

/** The row drawn for the item whose label is [label]. */
function rowOf(root: Element, label: string): Element {
  const item = [...root.querySelectorAll('[role="treeitem"]')].find(
    (one) => one.querySelector('[data-neba-label]')?.textContent === label
  )!;

  return item.firstElementChild!.firstElementChild!;
}

describe('TreeView focus ring', () => {
  it('rings the focused row and none of the rows in its branch', async () => {
    const screen = await render(
      <TreeView label="Files" defaultExpanded={['src']}>
        <TreeItem value="src" label="src">
          <TreeItem value="index" label="index.ts" />
        </TreeItem>
      </TreeView>
    );

    await expect.element(screen.getByText('index.ts')).toBeInTheDocument();
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => document.activeElement?.getAttribute('role')).toBe('treeitem');

    const root = screen.container;

    expect(getComputedStyle(rowOf(root, 'src')).outlineWidth).toBe('2px');
    expect(getComputedStyle(rowOf(root, 'index.ts')).outlineWidth).toBe('0px');
  });
});
