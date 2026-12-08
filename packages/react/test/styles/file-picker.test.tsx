/**
 * A FilePicker's glyph with the stylesheet on: it grows with `size` rather
 * than with the text around the picker.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { FilePicker } from 'neba';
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

function glyphWidth(root: Element): number {
  return root.querySelector('button svg')!.getBoundingClientRect().width;
}

describe("a FilePicker's glyph", () => {
  // The box set no font size, so the glyph was 1.8 times the page's text at
  // every size.
  it('is larger on a larger box, whatever the text around it', async () => {
    const screen = await render(
      <div style={{ fontSize: '16px' }}>
        <FilePicker size="xs" data-testid="xs" />
        <FilePicker size="xl" data-testid="xl" />
      </div>
    );

    expect(glyphWidth(screen.getByTestId('xl').element())).toBeGreaterThan(
      glyphWidth(screen.getByTestId('xs').element())
    );
  });
});
