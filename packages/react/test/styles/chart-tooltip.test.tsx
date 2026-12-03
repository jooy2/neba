/**
 * The panel a chart draws under the pointer, checked against the stylesheet.
 *
 * The panel has a widest width, and whether what is written in it stays inside
 * that width is decided by flex rules no component test loads.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { LineChart } from 'neba';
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

describe('the tooltip panel', () => {
  // The value could not shrink, so one wider than the panel's widest width ran
  // past its edge and out over the plot.
  it('wraps a value wider than the panel inside it', async () => {
    const screen = await render(
      <div style={{ width: 480 }}>
        <LineChart
          label="Deliveries"
          height={220}
          categories={['Mon', 'Tue', 'Wed']}
          series={[
            {
              name: 'Parcels',
              data: [
                12,
                {
                  y: 18,
                  label: 'Eighteen parcels, three of them held at the depot until Thursday'
                },
                9
              ]
            }
          ]}
        />
      </div>
    );
    const plot = screen.getByRole('img', { name: 'Deliveries' });

    await expect.poll(() => plot.element().querySelector('svg')).not.toBeNull();

    const width = plot.element().getBoundingClientRect().width;

    await plot.hover({ position: { x: width / 2, y: 110 } });

    const panel = await expect
      .poll(() => document.querySelector<HTMLElement>('[data-neba-tooltip]'))
      .not.toBeNull()
      .then(() => document.querySelector<HTMLElement>('[data-neba-tooltip]')!);
    const value = [...panel.querySelectorAll('li span')].find((one) =>
      one.textContent?.startsWith('Eighteen parcels')
    )!;
    const edge = panel.getBoundingClientRect();
    const text = value.getBoundingClientRect();

    expect(text.right).toBeLessThanOrEqual(edge.right);
    expect(text.left).toBeGreaterThanOrEqual(edge.left);
  });
});
