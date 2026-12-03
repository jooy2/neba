/**
 * A DataTable's pinned columns with the stylesheet on: the ground they are
 * drawn on covers what scrolls under them.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { DataTable, type DataTableColumn } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

interface Person {
  id: string;
  name: string;
  city: string;
}

const HEADERS: DataTableColumn<Person>[] = [
  { key: 'name', label: 'Name', pinned: 'start' },
  { key: 'city', label: 'City' }
];

const ITEMS: Person[] = [
  { id: 'a', name: 'Ada', city: 'Seoul' },
  { id: 'b', name: 'Bo', city: 'Oslo' }
];

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(() => {
  sheet.remove();
});

/** The alpha of a computed colour, whatever notation the browser writes it in. */
function alphaOf(color: string): number {
  const probe = document.createElement('canvas').getContext('2d')!;

  probe.fillStyle = color;
  probe.clearRect(0, 0, 1, 1);
  probe.fillRect(0, 0, 1, 1);

  return probe.getImageData(0, 0, 1, 1).data[3] / 255;
}

describe("a DataTable's pinned column", () => {
  // Its ground was the sheet's panel, which is mixed into a transparent
  // backing: white at 9% in the dark theme, so the cells scrolling under it
  // showed through.
  it.each(['light', 'dark'])('is opaque in the %s theme', async (theme) => {
    const screen = await render(
      <div className={theme === 'dark' ? 'dark' : undefined}>
        <DataTable headers={HEADERS} items={ITEMS} getRowKey={(row) => row.id} />
      </div>
    );
    const body = screen.getByText('Ada').element().closest('td')!;
    const heading = screen.getByText('Name').element().closest('th')!;

    expect(alphaOf(getComputedStyle(body).backgroundColor)).toBe(1);
    expect(alphaOf(getComputedStyle(heading).backgroundColor)).toBe(1);
  });
});
