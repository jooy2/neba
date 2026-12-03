/**
 * A DataList's hairlines, measured with the stylesheet on.
 *
 * Each rule was a border on the label and another on the value. The two broke
 * at the column gap, and since a label and its value are lined up on their
 * baselines rather than their tops, the halves sat at different heights.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Chip, DataList, DataListItem } from 'neba';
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

describe("a DataList's hairline", () => {
  it('runs across the whole row, in one piece', async () => {
    const screen = await render(
      <DataList dividers data-testid="list" style={{ width: 480 }}>
        <DataListItem label="Status">
          <Chip size="sm">Live</Chip>
        </DataListItem>
        <DataListItem label="Region">Frankfurt</DataListItem>
        <DataListItem label="Commit">8f2c1a</DataListItem>
      </DataList>
    );
    const list = screen.getByTestId('list').element();
    const box = list.getBoundingClientRect();
    const [, second] = list.children;

    for (const cell of list.querySelectorAll('dt, dd')) {
      expect(getComputedStyle(cell).borderTopWidth).toBe('0px');
    }

    const pair = second!.getBoundingClientRect();

    expect(getComputedStyle(second!).borderTopWidth).toBe('1px');
    expect(pair.left).toBeCloseTo(box.left, 0);
    expect(pair.width).toBeCloseTo(box.width, 0);
  });

  it('keeps every label against every other, and on its value’s baseline', async () => {
    const screen = await render(
      <DataList dividers data-testid="list" style={{ width: 480 }}>
        <DataListItem label="Status">Live</DataListItem>
        <DataListItem label="A much longer label">Frankfurt</DataListItem>
      </DataList>
    );
    const list = screen.getByTestId('list').element();
    const values = [...list.querySelectorAll('dd')].map((dd) => dd.getBoundingClientRect().left);
    const dt = list.querySelector('dt')!;
    const dd = list.querySelector('dd')!;

    expect(values[0]).toBeCloseTo(values[1]!, 0);
    // One line box each, of the same height.
    expect(getComputedStyle(dt).lineHeight).toBe(getComputedStyle(dd).lineHeight);
  });
});
