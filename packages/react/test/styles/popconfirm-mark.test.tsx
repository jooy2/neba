/**
 * A Popconfirm's severity mark, measured with the stylesheet on.
 *
 * The mark's `<svg>` carries no size of its own, and the span around it set
 * none, so it measured 0×0 and the mark the page calls "not decoration" was
 * never drawn.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Button, Popconfirm } from 'neba';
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

describe('the mark of a Popconfirm', () => {
  it('is drawn at the size of the text beside it', async () => {
    const screen = await render(
      <Popconfirm trigger={<Button>Delete</Button>} title="Delete this row?" onConfirm={() => {}} />
    );

    await screen.getByRole('button', { name: 'Delete' }).click();
    await expect.element(screen.getByText('Delete this row?')).toBeInTheDocument();

    const title = screen.getByText('Delete this row?').element();
    const mark = title.closest('.flex')!.parentElement!.querySelector('[aria-hidden="true"] svg')!;
    const box = mark.getBoundingClientRect();
    const text = parseFloat(getComputedStyle(title).fontSize);

    expect(box.width).toBeGreaterThan(text);
    expect(box.height).toBeGreaterThan(text);
  });
});
