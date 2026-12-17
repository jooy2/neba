/**
 * The focus ring on a table's sort heading and on a row that takes a click.
 *
 * Both were drawn with `[outline:none]` beside the focused ring, so at rest
 * there was no outline colour to move from and the ring snapped in. Each now
 * rests on a transparent ring of the same style, and its colour travels.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { DataTable, Table } from 'neba';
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

const items = [
  { id: 'a', name: 'Alpha' },
  { id: 'b', name: 'Beta' }
];
const headers = [{ key: 'name' as const, label: 'Name' }];

/** Whether [element] rests on a ring its colour can travel from. */
function restsOnARing(element: Element) {
  const style = getComputedStyle(element);

  expect(style.outlineStyle).toBe('solid');
  expect(style.outlineColor).toBe('rgba(0, 0, 0, 0)');
  expect(style.transitionProperty).toContain('outline-color');
}

describe('table rings', () => {
  it('fades the ring in on a sort heading', async () => {
    const screen = await render(
      <DataTable headers={headers} items={items} getRowKey={(row) => row.id} sortable />
    );

    restsOnARing(screen.getByRole('button', { name: 'Name', exact: false }).element());
  });

  it('fades the ring in on a row that takes a click', async () => {
    const screen = await render(<Table headers={headers} items={items} onRowClick={() => {}} />);

    restsOnARing(screen.getByRole('row').nth(1).element());
  });
});
