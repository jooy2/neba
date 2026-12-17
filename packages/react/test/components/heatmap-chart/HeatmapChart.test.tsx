import { describe, expect, it, vi } from 'vitest';
import { HeatmapChart } from 'neba';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';

const HOURS = ['00', '06', '12', '18'];

const TRAFFIC = [
  { name: 'Mon', data: [1, 20, 40, 8] },
  { name: 'Tue', data: [2, 24, 48, 9] },
  { name: 'Wed', data: [3, 28, 56, 11] }
];

const cells = (plot: Element) => [...plot.querySelectorAll('rect')];
const fills = (plot: Element) => cells(plot).map((rect) => rect.getAttribute('fill'));
const texts = (plot: Element) => [...plot.querySelectorAll('text')].map((node) => node.textContent);

/**
 * What the legend says. Scoped past the hidden table, which holds every one of
 * these numbers too — an unscoped query for `96` finds a table cell first.
 */
const legendText = (plot: Element) =>
  [...(plot.parentElement?.parentElement?.querySelectorAll('span') ?? [])]
    .filter((node) => !node.closest('table'))
    .map((node) => node.textContent);

/**
 * A chart is measured before it draws, so nothing reaches the DOM until the
 * host element has a width — `expect.element` retries, which is what makes
 * these assertions stable.
 */
describe('HeatmapChart', () => {
  describe('rendering', () => {
    it('exposes the plot as an image with its label', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions by hour" categories={HOURS} series={TRAFFIC} />
      );

      await expect
        .element(screen.getByRole('img', { name: 'Sessions by hour' }))
        .toBeInTheDocument();
    });

    it('draws a cell per row and column', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(cells(plot.element()).length).toBe(12);
    });

    it('leaves a gap undrawn rather than painting it as the bottom of the scale', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          categories={HOURS}
          series={[{ name: 'Mon', data: [1, null, 40, 8] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(cells(plot.element()).length).toBe(3);
    });

    it('names the rows and the columns, each in a band of its own', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      const written = texts(plot.element());

      expect(written).toContain('Mon');
      expect(written).toContain('12');
    });

    // The stride was worked out per label, so a short label kept a smaller one
    // than the longer label next to it and the two overlapped.
    it('thins the column labels on one stride', async () => {
      // Short and long labels side by side, so a per-label stride disagrees.
      const days = Array.from({ length: 30 }, (_, index) =>
        index % 2 === 0 ? `D${index}` : `Day number ${index}`
      );
      const screen = await render(
        <div style={{ width: 360 }}>
          <HeatmapChart
            label="March"
            categories={days}
            series={[{ name: 'Load', data: days.map((_, index) => index) }]}
          />
        </div>
      );
      const plot = screen.getByRole('img', { name: 'March' });

      await expect.poll(() => cells(plot.element()).length).toBeGreaterThan(0);

      const drawn = texts(plot.element())
        .filter((text): text is string => text !== null && days.includes(text))
        .map((text) => days.indexOf(text));
      const gaps = drawn.slice(1).map((index, at) => index - drawn[at]);

      expect(drawn.length).toBeGreaterThan(1);
      expect(new Set(gaps).size).toBe(1);
    });

    it('reflects a changed series on re-render', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      await expect.element(screen.getByRole('cell', { name: '56' })).toBeInTheDocument();

      await screen.rerender(
        <HeatmapChart
          label="Sessions"
          categories={HOURS}
          series={[{ name: 'Wed', data: [3, 28, 99, 11] }]}
        />
      );

      await expect.element(screen.getByRole('cell', { name: '99' })).toBeInTheDocument();
    });

    it('shows the empty state when there is nothing to draw', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" series={[]} empty="No sessions yet" />
      );

      await expect.element(screen.getByText('No sessions yet')).toBeInTheDocument();
      expect(screen.getByRole('table').query()).toBeNull();
    });
  });

  describe('the two axes', () => {
    // Both of them are category axes: the magnitude is on the ramp, which the
    // scale legend describes rather than an axis.
    it('names each axis where that axis is', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          categories={HOURS}
          series={TRAFFIC}
          xAxis={{ label: 'Hour' }}
          yAxis={{ label: 'Day' }}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      const written = texts(plot.element());

      expect(written).toContain('Hour');
      expect(written).toContain('Day');
    });

    it('drops a hidden axis and gives its band back to the cells', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );
      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.poll(() => cells(plot.element()).length).toBeGreaterThan(0);

      const before = cells(plot.element())[0].getAttribute('x');

      await screen.rerender(
        <HeatmapChart
          label="Sessions"
          categories={HOURS}
          series={TRAFFIC}
          xAxis={{ hidden: true }}
          yAxis={{ hidden: true }}
        />
      );

      const written = texts(plot.element());

      expect(written).not.toContain('Mon');
      expect(written).not.toContain('12');
      expect(Number(cells(plot.element())[0].getAttribute('x'))).toBeLessThan(Number(before));
    });

    it('writes each name through tickFormat', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          categories={HOURS}
          series={TRAFFIC}
          xAxis={{ tickFormat: (value) => `${value}h` }}
          yAxis={{ tickFormat: (value) => String(value).toUpperCase() }}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      const written = texts(plot.element());

      expect(written).toContain('12h');
      expect(written).toContain('MON');
    });

    it('turns the column names with tickAngle, and leaves the rows flat', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          categories={HOURS}
          series={TRAFFIC}
          xAxis={{ tickAngle: -45 }}
          yAxis={{ tickAngle: -45 }}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      const turned = [...plot.element().querySelectorAll('text')].filter((node) =>
        node.getAttribute('transform')?.startsWith('rotate(-45')
      );

      expect(turned.map((node) => node.textContent)).toEqual(HOURS);
    });

    it('is read by a grid and not by a treemap', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          shape="treemap"
          categories={HOURS}
          series={TRAFFIC}
          xAxis={{ label: 'Hour' }}
          yAxis={{ label: 'Day' }}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.poll(() => cells(plot.element()).length).toBeGreaterThan(0);
      expect(texts(plot.element())).not.toContain('Hour');
    });
  });

  describe('accessibility', () => {
    it('names itself when no label was given', async () => {
      const screen = await render(<HeatmapChart categories={HOURS} series={TRAFFIC} />);

      await expect.element(screen.getByRole('img', { name: 'Chart' })).toBeInTheDocument();
    });

    it('is described by the cell count and range rather than by its table', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      await expect
        .element(screen.getByRole('img', { name: 'Sessions' }))
        .toHaveAccessibleDescription('Data points: 12. Range: 1 to 56.');
    });

    it('keeps the readout outside the picture', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      // `role="img"` is a leaf: everything under it is cut out of the
      // accessibility tree, so a live region in there would announce to nobody.
      const status = screen.getByRole('status');

      await expect.element(status).toBeInTheDocument();
      expect(plot.element().contains(status.element())).toBe(false);
    });
  });

  describe('colour', () => {
    it('takes the sequential ramp and not the categorical palette', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      const used = fills(plot.element());

      expect(used.every((fill) => fill?.startsWith('var(--neba-chart-seq-'))).toBe(true);
      // A magnitude is one hue; the eight-slot ramp is for identity.
      expect(used.some((fill) => /--neba-chart-\d/.test(fill ?? ''))).toBe(false);
    });

    it('puts the smallest value on the palest step and the largest on the deepest', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={['a', 'b']} series={[{ data: [0, 100] }]} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(fills(plot.element())).toEqual(['var(--neba-chart-seq-1)', 'var(--neba-chart-seq-5)']);
    });

    it('scales one ladder across every row rather than one per row', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          categories={['a', 'b']}
          series={[
            { name: 'Small', data: [0, 1] },
            { name: 'Large', data: [99, 100] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      // Per-row scaling would paint the small row's 1 as deeply as the large
      // row's 100, and a cell's colour would stop meaning a number.
      const [, small, , large] = fills(plot.element());

      expect(small).toBe('var(--neba-chart-seq-1)');
      expect(large).toBe('var(--neba-chart-seq-5)');
    });

    it('turns over at the midpoint with a diverging scale', async () => {
      const screen = await render(
        <HeatmapChart
          label="Against target"
          scale="diverging"
          categories={['a', 'b', 'c']}
          series={[{ data: [-10, 0, 10] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Against target' });

      await expect.element(plot).toBeInTheDocument();
      expect(fills(plot.element())).toEqual([
        'var(--neba-chart-div-1)',
        'var(--neba-chart-div-3)',
        'var(--neba-chart-div-5)'
      ]);
    });

    it('moves the turn when midpoint says so', async () => {
      const screen = await render(
        <HeatmapChart
          label="Against target"
          scale="diverging"
          midpoint={50}
          categories={['a', 'b', 'c']}
          series={[{ data: [0, 50, 100] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Against target' });

      await expect.element(plot).toBeInTheDocument();
      expect(fills(plot.element())[1]).toBe('var(--neba-chart-div-3)');
    });

    it('lets a cell keep a colour of its own', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          categories={['a', 'b']}
          series={[{ data: [1, { x: 'b', y: 2, color: 'danger' }] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(fills(plot.element())[1]).toBe('var(--neba-danger-accent)');
    });
  });

  describe('the scale legend', () => {
    it('is a bar with its ends labelled, not a list of swatches', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={['a', 'b']} series={[{ data: [4, 96] }]} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(legendText(plot.element())).toContain('4');
      expect(legendText(plot.element())).toContain('96');
      // Nothing to click: there is no series to filter, only a magnitude.
      expect(screen.getByRole('button').query()).toBeNull();
    });

    it('names the midpoint on a diverging scale', async () => {
      const screen = await render(
        <HeatmapChart
          label="Against target"
          scale="diverging"
          midpoint={20}
          categories={['a', 'b']}
          series={[{ data: [0, 40] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Against target' });

      await expect.element(plot).toBeInTheDocument();
      expect(legendText(plot.element())).toContain('20');
    });

    it('can be turned off', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          legend={false}
          categories={['a', 'b']}
          series={[{ data: [4, 96] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(legendText(plot.element())).not.toContain('96');
    });
  });

  describe('treemap', () => {
    it('draws a tile per datum, sized by its share', async () => {
      const screen = await render(
        <HeatmapChart
          label="Storage"
          shape="treemap"
          height={200}
          series={[
            {
              name: 'Platform',
              data: [
                { x: 'Builds', y: 300 },
                { x: 'Logs', y: 100 }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Storage' });

      await expect.element(plot).toBeInTheDocument();

      const areas = cells(plot.element()).map(
        (rect) => Number(rect.getAttribute('width')) * Number(rect.getAttribute('height'))
      );

      expect(areas).toHaveLength(2);
      // Three times the value is three times the ink. The 2px gap on each side
      // makes it approximate, so the tolerance is generous rather than exact.
      expect(areas[0] / areas[1]).toBeGreaterThan(2.4);
      expect(areas[0] / areas[1]).toBeLessThan(3.6);
    });

    it('fills the box', async () => {
      const screen = await render(
        <HeatmapChart
          label="Storage"
          shape="treemap"
          height={200}
          series={[
            {
              name: 'Platform',
              data: [
                { x: 'a', y: 3 },
                { x: 'b', y: 2 },
                { x: 'c', y: 1 }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Storage' });

      await expect.element(plot).toBeInTheDocument();

      const box = plot.element().getBoundingClientRect();
      const covered = cells(plot.element()).reduce(
        (sum, rect) =>
          sum + Number(rect.getAttribute('width')) * Number(rect.getAttribute('height')),
        0
      );

      expect(covered / (box.width * 200)).toBeGreaterThan(0.9);
    });

    it('names each tile after itself rather than after its group', async () => {
      const screen = await render(
        <HeatmapChart
          label="Storage"
          shape="treemap"
          height={220}
          series={[
            {
              name: 'Platform',
              data: [
                { x: 'Builds', y: 300 },
                { x: 'Logs', y: 200 }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Storage' });

      await expect.element(plot).toBeInTheDocument();

      const written = texts(plot.element());

      expect(written).toContain('Builds');
      expect(written).toContain('Logs');
      expect(written).not.toContain('Platform');
    });

    it('keeps a negative out of the picture and in the table', async () => {
      const screen = await render(
        <HeatmapChart
          label="Storage"
          shape="treemap"
          height={200}
          series={[
            {
              name: 'Platform',
              data: [
                { x: 'a', y: 300 },
                { x: 'b', y: -50 }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Storage' });

      await expect.element(plot).toBeInTheDocument();
      expect(cells(plot.element()).length).toBe(1);
      await expect.element(screen.getByRole('cell', { name: '-50' })).toBeInTheDocument();
    });
  });

  describe('valueLabels', () => {
    it('writes nothing on a grid cell by default', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(texts(plot.element())).not.toContain('40');
    });

    it('writes the value on every cell with all', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" valueLabels="all" categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      expect(texts(plot.element())).toContain('40');
    });
  });

  describe('the table', () => {
    it('is the grid, with the rows and the columns named', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" categories={HOURS} series={TRAFFIC} />
      );

      const table = screen.getByRole('table', { name: 'Sessions' });

      await expect.element(table).toBeInTheDocument();
      await expect.element(screen.getByRole('rowheader', { name: 'Tue' })).toBeInTheDocument();
      await expect.element(screen.getByRole('columnheader', { name: '18' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '48' })).toBeInTheDocument();
    });

    // The columns came from the first group's names, so a second group's tiles
    // were written under the first group's headings.
    it('puts every treemap tile under a column of its own name', async () => {
      const screen = await render(
        <HeatmapChart
          label="Storage"
          shape="treemap"
          height={220}
          series={[
            { name: 'Platform', data: [{ x: 'Builds', y: 300 }] },
            { name: 'Product', data: [{ x: 'Media', y: 120 }] }
          ]}
        />
      );

      const table = screen.getByRole('table', { name: 'Storage' });

      await expect.element(table).toBeInTheDocument();

      const heads = [...table.element().querySelectorAll('thead th')].map((th) => th.textContent);

      expect(heads).toEqual(['', 'Builds', 'Media']);

      const rows = [...table.element().querySelectorAll('tbody tr')].map((tr) =>
        [...tr.children].map((cell) => cell.textContent)
      );

      expect(rows).toEqual([
        ['Platform', '300', ''],
        ['Product', '', '120']
      ]);
    });

    // Seven rows of a hundred columns is seven hundred cells, which is past
    // the point where the body is written after the first paint.
    it('writes its rows after the first paint past five hundred cells', async () => {
      const wide = Array.from({ length: 7 }, (_, row) => ({
        name: `Row ${row + 1}`,
        data: Array.from({ length: 100 }, (_, column) => row * 100 + column)
      }));
      const html = new DOMParser().parseFromString(
        renderToString(<HeatmapChart label="Load" series={wide} />),
        'text/html'
      );

      expect(html.querySelectorAll('thead th')).toHaveLength(101);
      expect(html.querySelectorAll('tbody tr')).toHaveLength(0);

      const screen = await render(<HeatmapChart label="Load" series={wide} />);
      const table = screen.getByRole('table', { name: 'Load' });

      await expect
        .poll(() => table.element().querySelectorAll('tbody tr').length, { timeout: 5000 })
        .toBe(7);
      await expect.element(table).not.toHaveAttribute('aria-busy');
      await expect.element(screen.getByRole('rowheader', { name: 'Row 7' })).toBeInTheDocument();
    });

    it('writes every row into the server HTML at five hundred cells', () => {
      const html = renderToString(
        <HeatmapChart
          label="Load"
          series={Array.from({ length: 5 }, (_, row) => ({
            name: `Row ${row + 1}`,
            data: Array.from({ length: 100 }, (_, column) => column)
          }))}
        />
      );

      expect(
        new DOMParser().parseFromString(html, 'text/html').querySelectorAll('tbody tr')
      ).toHaveLength(5);
    });
  });

  describe('keyboard', () => {
    it('leaves Escape to what it sits in when nothing is being read', async () => {
      const taken: boolean[] = [];
      const screen = await render(
        <div onKeyDown={(event) => taken.push(event.defaultPrevented)}>
          <HeatmapChart label="Sessions" height={200} categories={HOURS} series={TRAFFIC} />
        </div>
      );
      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      await userEvent.unhover(plot);
      plot.element().focus();

      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('{Escape}');

      expect(taken).toEqual([false, true, true]);
    });

    // Down used to mean the same as right, so a column could not be followed.
    it('moves along the column with the vertical arrows on a grid', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" height={200} categories={HOURS} series={TRAFFIC} />
      );
      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      // A mouse left over the plot by an earlier test would pick a cell of its own.
      await userEvent.unhover(plot);
      plot.element().focus();

      const status = screen.getByRole('status');

      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      await expect.element(status).toMatchTextContent('Mon · 06');

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(status).toMatchTextContent('Tue · 06');

      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await expect.element(status).toMatchTextContent('Wed · 06');

      await userEvent.keyboard('{ArrowUp}');
      await expect.element(status).toMatchTextContent('Tue · 06');
    });

    it('walks a treemap largest tile first whichever arrow is pressed', async () => {
      const screen = await render(
        <HeatmapChart
          label="Storage"
          shape="treemap"
          height={220}
          series={[
            {
              name: 'Platform',
              data: [
                { x: 'Logs', y: 100 },
                { x: 'Builds', y: 300 }
              ]
            }
          ]}
        />
      );
      const plot = screen.getByRole('img', { name: 'Storage' });

      await expect.element(plot).toBeInTheDocument();
      // A mouse left over the plot by an earlier test would pick a cell of its own.
      await userEvent.unhover(plot);
      plot.element().focus();

      const status = screen.getByRole('status');

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(status).toMatchTextContent('Builds');

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(status).toMatchTextContent('Logs');
    });
  });

  describe('tooltip', () => {
    it('names both coordinates of the cell under the pointer', async () => {
      const screen = await render(
        <HeatmapChart label="Sessions" height={200} categories={HOURS} series={TRAFFIC} />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      // Row-major, four columns a row: the ninth is the third row's first cell.
      const cell = cells(plot.element())[8];

      await plot.hover({
        position: {
          x: Number(cell.getAttribute('x')) + Number(cell.getAttribute('width')) / 2,
          y: Number(cell.getAttribute('y')) + Number(cell.getAttribute('height')) / 2
        }
      });

      const status = screen.getByRole('status');

      await expect.element(status).toBeInTheDocument();
      expect(status.element().textContent).toContain('Wed');
      expect(status.element().textContent).toContain('00');
    });

    // Every cell's label was formatted, measured and cut again each time the
    // pointer crossed into a new cell, for a picture where one cell changed.
    it('writes no cell again as the pointer moves from one to the next', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          height={300}
          valueLabels="all"
          series={Array.from({ length: 10 }, (_, row) => ({
            name: `R${row}`,
            data: Array.from({ length: 10 }, (_, column) => row * 10 + column)
          }))}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      await expect.poll(() => cells(plot.element()).length).toBe(100);

      const centre = (cell: Element) => ({
        x: Number(cell.getAttribute('x')) + Number(cell.getAttribute('width')) / 2,
        y: Number(cell.getAttribute('y')) + Number(cell.getAttribute('height')) / 2
      });
      const status = screen.getByRole('status');

      await plot.hover({ position: centre(cells(plot.element())[0]) });
      await expect.element(status).toMatchTextContent('R0');

      // `format` is a getter that hands back a bound function, so each number
      // the chart writes is one read of it.
      const formats = vi.spyOn(Intl.NumberFormat.prototype as { format: unknown }, 'format', 'get');

      try {
        await plot.hover({ position: centre(cells(plot.element())[55]) });
        await expect.element(status).toMatchTextContent('R5');

        // The tooltip's number, the status line's and the summary's, and no
        // more: a hundred cells formatted again would be a hundred.
        expect(formats.mock.calls.length).toBeLessThan(10);
      } finally {
        formats.mockRestore();
      }
    });

    it('is not reachable when it is turned off', async () => {
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          height={200}
          tooltip={false}
          categories={HOURS}
          series={TRAFFIC}
        />
      );

      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();

      const cell = cells(plot.element())[0];

      await plot.hover({
        position: {
          x: Number(cell.getAttribute('x')) + 4,
          y: Number(cell.getAttribute('y')) + 4
        }
      });

      expect(screen.getByRole('status').query()).toBeNull();
    });
  });

  // A string `height` is any CSS length, as the type says, and it used to draw
  // nothing or be ignored.
  describe('a CSS length as the height', () => {
    it('draws at the height the length comes to', async () => {
      const screen = await render(
        <div style={{ width: 320, fontSize: 16 }}>
          <HeatmapChart label="Sessions" height="10rem" categories={HOURS} series={TRAFFIC} />
        </div>
      );
      const plot = screen.getByRole('img', { name: 'Sessions' });

      await expect.element(plot).toBeInTheDocument();
      await expect
        .poll(() => plot.element().querySelector('svg')?.getAttribute('viewBox')?.split(' ')[3])
        .toBe('160');
    });
  });

  describe('export', () => {
    it('writes the grid, a row per series and a column per category', async () => {
      const onExport = vi.fn();
      const screen = await render(
        <HeatmapChart
          label="Sessions"
          exportable
          onExport={onExport}
          categories={HOURS}
          series={[
            { name: 'Mon', data: [1, 20, null, 8] },
            { name: 'Tue', data: [2, 24, 48, 9] }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Export Sessions as CSV' }).click();
      await expect.poll(() => onExport.mock.calls.length).toBe(1);

      const lines = (onExport.mock.calls[0][0] as string).replace('\uFEFF', '').split('\r\n');

      expect(lines.slice(0, 3)).toEqual([',00,06,12,18', 'Mon,1,20,,8', 'Tue,2,24,48,9']);
    });

    // A treemap's columns are every name a group uses, in the order they are
    // first met, and a group without one of them leaves its cell empty.
    it('writes a treemap as its groups against every name they use', async () => {
      const onExport = vi.fn();
      const screen = await render(
        <HeatmapChart
          label="Spend"
          shape="treemap"
          exportable
          onExport={onExport}
          series={[
            {
              name: 'Cloud',
              data: [
                { x: 'Compute', y: 40 },
                { x: 'Storage', y: 10 }
              ]
            },
            { name: 'People', data: [{ x: 'Salaries', y: 70 }] }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Export Spend as CSV' }).click();
      await expect.poll(() => onExport.mock.calls.length).toBe(1);

      const lines = (onExport.mock.calls[0][0] as string).replace('\uFEFF', '').split('\r\n');

      expect(lines.slice(0, 3)).toEqual([
        ',Compute,Storage,Salaries',
        'Cloud,40,10,',
        'People,,,70'
      ]);
    });
  });
});
