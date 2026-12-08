/**
 * The small ×s, measured with the stylesheet on.
 *
 * Each one rested at seven tenths of its ink and came up to all of it under
 * the pointer, which is a state carried in `opacity`. They are drawn whole
 * now, and the pointer lays a wash of their ink behind them.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { Alert, Chip, DatePicker, FilePicker } from 'neba';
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

const transparent = 'rgba(0, 0, 0, 0)';

describe('a small ×', () => {
  it('is drawn whole at rest, on every component that draws one', async () => {
    const screen = await render(
      <div>
        <Alert title="Saved" onClose={() => {}} />
        <Chip onDelete={() => {}}>Design</Chip>
        <DatePicker label="Due" clearable defaultValue={new Date(2026, 0, 5)} />
        <FilePicker
          label="Files"
          defaultValue={[new File(['a'], 'notes.txt', { type: 'text/plain' })]}
        />
      </div>
    );

    const buttons = [
      screen.getByRole('button', { name: 'Dismiss' }),
      screen.getByRole('button', { name: 'Remove Design' }),
      screen.getByRole('button', { name: 'Clear' }),
      screen.getByRole('button', { name: 'Remove notes.txt' })
    ];

    for (const button of buttons) {
      expect(getComputedStyle(button.element()).opacity).toBe('1');
    }
  });

  it('lays a wash of its ink behind it under the pointer', async () => {
    const screen = await render(<Chip onDelete={() => {}}>Design</Chip>);
    const remove = screen.getByRole('button', { name: 'Remove Design' });

    expect(getComputedStyle(remove.element()).backgroundColor).toBe(transparent);

    await userEvent.hover(remove);

    await expect
      .poll(() => getComputedStyle(remove.element()).backgroundColor)
      .not.toBe(transparent);
    expect(getComputedStyle(remove.element()).opacity).toBe('1');
  });
});
