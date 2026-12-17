import { Profiler } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { ScatterChart } from 'neba';
import { ko, registerMessages } from 'neba/locales';

registerMessages('ko', ko);

/** Four points, spread far enough apart that a hit test cannot be ambiguous. */
const CLOUD = [
  { x: 10, y: 10 },
  { x: 20, y: 40 },
  { x: 30, y: 20 },
  { x: 40, y: 50 }
];

const BUBBLES = [
  { x: 10, y: 10, z: 4 },
  { x: 20, y: 40, z: 16 },
  { x: 30, y: 20, z: 64 }
];

/** Every mark the plot drew: each is a path inside the group that rings them. */
const marksOf = (plot: Element) => [
  ...plot.querySelectorAll<SVGPathElement>('g[stroke="var(--neba-chart-gap)"] path')
];

/** How many marks the plot drew. */
const markCount = (plot: Element) => marksOf(plot).length;

const markPaths = (plot: Element) => marksOf(plot).map((path) => path.getAttribute('d'));

/** The radius of each circular mark, read back out of its path. */
const markRadii = (plot: Element) =>
  markPaths(plot).map((d) => Number((d ?? '').match(/a([\d.]+) /)![1]));

/**
 * Where each circular mark sits, read back out of its path.
 *
 * A circle is drawn as `M{cx - r} {cy}a{r} {r} …`, so the centre is the start
 * point pushed right by the radius. Hovering a mark has to be aimed at where
 * the mark actually is: the plot is as wide as the window, so any hard-coded
 * pixel would be aiming at the middle of nothing.
 */
const markCentres = (plot: Element) =>
  markPaths(plot).map((d) => {
    const [, x, y, r] = (d ?? '').match(/M(-?[\d.]+) (-?[\d.]+)a([\d.]+) /)!;

    return { x: Number(x) + Number(r), y: Number(y) };
  });

/**
 * A chart is measured before it draws, so nothing reaches the DOM until the
 * host element has a width — `expect.element` retries, which is what makes
 * these assertions stable.
 */
describe('ScatterChart', () => {
  describe('rendering', () => {
    it('exposes the plot as an image with its label', async () => {
      const screen = await render(
        <ScatterChart label="Spend against revenue" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      await expect
        .element(screen.getByRole('img', { name: 'Spend against revenue' }))
        .toBeInTheDocument();
    });

    // A brush windows a series by index, which on a cloud is an arbitrary cut,
    // and a second axis had nothing here to write its numbers in its format.
    it('takes neither a brush nor a second value axis', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[{ name: 'Q1', data: CLOUD, axis: 'secondary' }]}
          // @ts-expect-error a scatter cannot window a cloud by index
          brush
          secondaryAxis={{ label: 'Rate' }}
        />
      );
      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(screen.getByRole('slider').query()).toBeNull();
      expect(markCount(plot.element())).toBe(4);
      expect(
        [...plot.element().querySelectorAll('text')].map((node) => node.textContent)
      ).not.toContain('Rate');
    });

    it('draws one mark per point', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(markCount(plot.element())).toBe(4);
    });

    it('draws marks for every series', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'Q1', data: CLOUD },
            { name: 'Q2', data: BUBBLES }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(markCount(plot.element())).toBe(7);
    });

    // Each mark carried a class, a `style` with three properties, its fill and
    // its ring, which made a thousand points 390 kB of server HTML. What every
    // mark of a series shares is said once around them.
    it('writes on a mark only what is its own', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          shape="varied"
          series={[
            { name: 'A', data: [CLOUD[0], { ...CLOUD[1], color: 'var(--neba-danger-fill)' }] },
            { name: 'B', data: [CLOUD[2]] },
            { name: 'C', data: [CLOUD[3]] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      await expect.poll(() => markCount(plot.element())).toBe(4);

      const marks = marksOf(plot.element());
      const own = marks.find((mark) => mark.hasAttribute('fill'));

      expect(marks.map((mark) => mark.getAttributeNames().sort().join(' ')).sort()).toEqual([
        'd',
        'd',
        'd',
        'd fill'
      ]);
      expect(own?.getAttribute('fill')).toBe('var(--neba-danger-fill)');

      // A series' group holds its fill, and a triangle's where its point is.
      const groups = marks.map((mark) => mark.parentElement!);

      expect(groups[0].getAttribute('fill')).toBe('var(--neba-chart-1)');
      expect(groups[3].getAttribute('fill')).toBe('var(--neba-chart-3)');
      expect(groups[3].style.getPropertyValue('--n-origin')).toBe('50% 66.6667%');
      expect(groups[0].style.getPropertyValue('--n-origin')).toBe('');
    });

    // Painted largest first across the series, bubbles cannot be grouped by
    // series, so each one says its own fill and, as a triangle, its origin.
    it('writes a bubble its fill, and its origin when it is a triangle', async () => {
      const screen = await render(
        <ScatterChart label="Spend" shape="triangle" series={[{ name: 'A', data: BUBBLES }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      await expect.poll(() => markCount(plot.element())).toBe(3);

      for (const mark of marksOf(plot.element())) {
        expect(mark.getAttributeNames().sort()).toEqual(['d', 'fill', 'style']);
        expect(mark.style.getPropertyValue('--n-origin')).toBe('50% 66.6667%');
      }
    });

    it('draws no mark for a gap', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            {
              name: 'Q1',
              data: [
                { x: 1, y: 1 },
                { x: 2, y: null },
                { x: 3, y: 3 }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(markCount(plot.element())).toBe(2);
    });

    it('reflects a changed series on re-render', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      await expect.element(screen.getByRole('cell', { name: '50' })).toBeInTheDocument();

      await screen.rerender(
        <ScatterChart
          label="Spend"
          series={[{ name: 'Q1', data: [...CLOUD.slice(0, 3), { x: 40, y: 99 }] }]}
        />
      );

      await expect.element(screen.getByRole('cell', { name: '99' })).toBeInTheDocument();
    });

    it('shows the empty state rather than an axis when there is nothing to draw', async () => {
      const screen = await render(<ScatterChart label="Spend" series={[]} empty="No data yet" />);

      await expect.element(screen.getByText('No data yet')).toBeInTheDocument();
      expect(screen.getByRole('table').query()).toBeNull();
    });

    it('shows the empty state when x is not a number', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          empty="No data yet"
          series={[{ name: 'Q1', data: [{ x: 'Seoul', y: 10 }] }]}
        />
      );

      await expect.element(screen.getByText('No data yet')).toBeInTheDocument();
    });
  });

  describe('the value x axis', () => {
    it('ticks at numbers rather than at the points', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          xAxis={{ min: 0, max: 100, tickCount: 4 }}
          series={[{ name: 'Q1', data: CLOUD }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      expect(texts).toContain('0');
      expect(texts).toContain('100');
    });

    it('writes each x tick through the axis tickFormat', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          xAxis={{ min: 2000, max: 2020, tickCount: 2, tickFormat: (value) => `Y${value}` }}
          series={[{ name: 'Q1', data: CLOUD }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      expect(texts).toContain('Y2000');
      expect(texts).toContain('Y2020');
    });

    it('does not drag the scale down to zero', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      // The data runs 10..40 on x and 10..50 on y. A scale forced through zero
      // would put every mark in one corner, and a `0` on both axes is how that
      // shows up in the ticks.
      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      expect(texts).not.toContain('0');
    });

    it('places a mark by its own x rather than by its index', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          height={200}
          yAxis={{ hidden: true }}
          series={[
            {
              name: 'Q1',
              data: [
                { x: 0, y: 5 },
                { x: 100, y: 5 }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      // Two points at the same y, at opposite ends of the x scale: the marks
      // have to differ in x and agree in y.
      const [first, second] = markPaths(plot.element()).map((d) =>
        (d ?? '')
          .match(/M(-?[\d.]+) (-?[\d.]+)/)!
          .slice(1)
          .map(Number)
      );

      expect(second[0]).toBeGreaterThan(first[0]);
      expect(second[1]).toBeCloseTo(first[1], 5);
    });

    it('casts a grid in both directions', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          xAxis={{ tickCount: 2 }}
          yAxis={{ tickCount: 2 }}
          series={[{ name: 'Q1', data: CLOUD }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const lines = [...plot.element().querySelectorAll('line')];
      const vertical = lines.filter((line) => line.getAttribute('x1') === line.getAttribute('x2'));
      const horizontal = lines.filter(
        (line) => line.getAttribute('y1') === line.getAttribute('y2')
      );

      expect(vertical.length).toBeGreaterThan(0);
      expect(horizontal.length).toBeGreaterThan(0);
    });

    it('drops the x grid when the axis says so', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          xAxis={{ grid: false }}
          series={[{ name: 'Q1', data: CLOUD }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const vertical = [...plot.element().querySelectorAll('line')].filter(
        (line) => line.getAttribute('x1') === line.getAttribute('x2')
      );

      expect(vertical.length).toBe(0);
    });
  });

  // The file was the frame's grid, which filed series B's y against series
  // A's x and dropped `z`.
  describe('export', () => {
    it('writes a row per point, with its own x and its size', async () => {
      const onExport = vi.fn();
      const screen = await render(
        <ScatterChart
          label="Cities"
          exportable
          onExport={onExport}
          xAxis={{ label: 'Area' }}
          yAxis={{ label: 'People' }}
          series={[
            { name: 'North', data: BUBBLES.slice(0, 2) },
            { name: 'South', data: [{ x: 99, y: 7 }] }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Export Cities as CSV' }).click();
      await expect.poll(() => onExport.mock.calls.length).toBe(1);

      const lines = (onExport.mock.calls[0][0] as string).replace('\uFEFF', '').split('\r\n');

      expect(lines.slice(0, 4)).toEqual([
        ',Area,People,Size',
        'North,10,10,4',
        'North,20,40,16',
        'South,99,7,'
      ]);
    });
  });

  describe('bubbles', () => {
    it('scales a radius by the square root of z, not by z', async () => {
      const screen = await render(
        <ScatterChart label="Spend" maxRadius={40} series={[{ name: 'Q1', data: BUBBLES }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      // A circle is drawn as `M(cx - r) cy a r r …`, so the radius is the third
      // number in the path. z of 4, 16 and 64 is a sixteenfold range, which as
      // an area is a fourfold range of radius: 10, 20, 40.
      const radii = markRadii(plot.element()).sort((a, b) => a - b);

      expect(radii).toHaveLength(3);
      expect(radii[2]).toBeCloseTo(40, 4);
      expect(radii[1]).toBeCloseTo(20, 4);
      expect(radii[0]).toBeCloseTo(10, 4);
    });

    it('paints the largest first, so a nested bubble stays visible', async () => {
      const screen = await render(
        <ScatterChart label="Spend" maxRadius={40} series={[{ name: 'Q1', data: BUBBLES }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const radii = markRadii(plot.element());

      expect(radii).toEqual([...radii].sort((a, b) => b - a));
    });

    it('draws a point with no z at the plain radius', async () => {
      const screen = await render(
        <ScatterChart label="Spend" pointRadius={7} series={[{ name: 'Q1', data: CLOUD }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const radii = markRadii(plot.element());

      expect(radii).toEqual([7, 7, 7, 7]);
    });

    it('keeps the z scale steady when a series is hidden', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          maxRadius={40}
          series={[
            { name: 'Small', data: [{ x: 1, y: 1, z: 4 }] },
            { name: 'Large', data: [{ x: 2, y: 2, z: 64 }] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      // z of 4 against a top of 64 is a quarter of the radius.
      expect(Math.min(...markRadii(plot.element()))).toBeCloseTo(10, 4);

      await screen.getByRole('button', { name: 'Large' }).click();

      // The largest z is gone from the picture but not from the scale, so the
      // bubble that is left is exactly the size it always was — a size that
      // changed on a legend click would be a legend that rewrites the data.
      await expect
        .element(screen.getByRole('button', { name: 'Large' }))
        .toHaveAttribute('aria-pressed', 'false');
      expect(markRadii(plot.element())).toEqual([expect.closeTo(10, 4)]);
    });
  });

  describe('shape', () => {
    it('draws circles for three series', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'A', data: [{ x: 1, y: 1 }] },
            { name: 'B', data: [{ x: 2, y: 2 }] },
            { name: 'C', data: [{ x: 3, y: 3 }] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      // An arc command is what makes a path a circle.
      expect(markPaths(plot.element()).every((d) => d?.includes('a'))).toBe(true);
    });

    it('varies the shape from the fourth series on', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'A', data: [{ x: 1, y: 1 }] },
            { name: 'B', data: [{ x: 2, y: 2 }] },
            { name: 'C', data: [{ x: 3, y: 3 }] },
            { name: 'D', data: [{ x: 4, y: 4 }] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const shapes = new Set(markPaths(plot.element()));

      expect(shapes.size).toBe(4);
      // Only the first is still a circle.
      expect(markPaths(plot.element()).filter((d) => d?.includes('a')).length).toBe(1);
    });

    it('leaves them circles when every series brought its own colour', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'A', color: 'primary', data: [{ x: 1, y: 1 }] },
            { name: 'B', color: 'success', data: [{ x: 2, y: 2 }] },
            { name: 'C', color: 'warning', data: [{ x: 3, y: 3 }] },
            { name: 'D', color: 'danger', data: [{ x: 4, y: 4 }] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(markPaths(plot.element()).every((d) => d?.includes('a'))).toBe(true);
    });

    it('takes one shape for every mark when it is named', async () => {
      const screen = await render(
        <ScatterChart label="Spend" shape="square" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(markPaths(plot.element()).every((d) => d?.startsWith('M') && !d.includes('a'))).toBe(
        true
      );
    });

    it('gives the legend the same shape as the marks', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          shape="varied"
          series={[
            { name: 'A', data: [{ x: 1, y: 1 }] },
            { name: 'B', data: [{ x: 2, y: 2 }] }
          ]}
        />
      );

      const entry = screen.getByRole('button', { name: 'B' });

      await expect.element(entry).toBeInTheDocument();
      // A square, which is what slot two is handed — not the default swatch.
      expect(entry.element().querySelector('svg path')?.getAttribute('d')).not.toContain('a');
    });
  });

  describe('the highlight', () => {
    /**
     * A scatter mark is an arbitrary `<path>`, so its size lives inside `d`,
     * which nothing can travel along — it used to be redrawn a pixel bigger the
     * frame the crosshair reached it. It grows on `scale` now, about the point
     * it is pinned to rather than the middle of its own bounding box, so a
     * triangle grows where it stands instead of drifting as it grows.
     */
    it('grows the mark under the crosshair on a property that travels', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'A', data: [{ x: 1, y: 1 }] }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      await expect.poll(() => markCount(plot.element())).toBe(1);

      const [mark] = marksOf(plot.element());
      const ring = mark.closest('g[stroke]')!;

      // One `transition` shorthand naming all three for every mark, never two
      // beside each other: two shorthands on one element are decided by
      // stylesheet order rather than by intent, and a mark that both fades and
      // grows would keep only whichever Tailwind happened to emit last.
      const declarations = (ring.getAttribute('class') ?? '').match(/transition:/g) ?? [];

      expect(declarations).toHaveLength(1);
      expect(ring.getAttribute('class')).toContain(',scale_');
      expect(ring.getAttribute('class')).toContain('[transform-box:fill-box]');
      expect(mark.style.scale).toBe('');

      const { x, y } = markCentres(plot.element())[0];

      await plot.hover({ position: { x, y } });
      // A 4px dot grows by a pixel.
      await expect.poll(() => mark.style.scale).toBe('1.25');
    });

    // The marks are drawn in blocks so that a move redraws only the two that
    // changed, and the mark the pointer left has to shrink back even when the
    // one it reached is drawn by another block.
    it('moves the highlight from one mark to the next across a long series', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          height={240}
          xAxis={{ hidden: true }}
          yAxis={{ hidden: true }}
          series={[
            {
              name: 'A',
              data: Array.from({ length: 200 }, (_, index) => ({ x: index, y: index }))
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const paths = () => marksOf(plot.element());
      const centres = markCentres(plot.element());

      await plot.hover({ position: centres[0] });
      await expect.poll(() => paths()[0].style.scale).not.toBe('');

      await plot.hover({ position: centres[199] });
      await expect.poll(() => paths()[199].style.scale).not.toBe('');

      expect(paths().filter((path) => path.style.scale !== '')).toHaveLength(1);
    });
  });

  describe('the table', () => {
    it('gives every point a row of its own', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      const table = screen.getByRole('table', { name: 'Spend' });

      await expect.element(table).toBeInTheDocument();
      expect(table.element().querySelectorAll('tbody tr').length).toBe(4);
      await expect.element(screen.getByRole('cell', { name: '40' }).first()).toBeInTheDocument();
    });

    it('names its columns from the axis labels', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          xAxis={{ label: 'Spend' }}
          yAxis={{ label: 'Revenue' }}
          series={[{ name: 'Q1', data: CLOUD }]}
        />
      );

      await expect
        .element(screen.getByRole('columnheader', { name: 'Revenue' }))
        .toBeInTheDocument();
    });

    it('falls back to x and y when the axes are unnamed', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      await expect.element(screen.getByRole('columnheader', { name: 'x' })).toBeInTheDocument();
      await expect.element(screen.getByRole('columnheader', { name: 'y' })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Size' }).query()).toBeNull();
    });

    it('adds a z column only when a point has one', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: BUBBLES }]} />
      );

      await expect.element(screen.getByRole('columnheader', { name: 'Size' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '64' })).toBeInTheDocument();
    });

    it('names the size column in the language it was given', async () => {
      const screen = await render(
        <ScatterChart label="Spend" locale="ko" series={[{ name: 'Q1', data: BUBBLES }]} />
      );

      await expect.element(screen.getByRole('columnheader', { name: '크기' })).toBeInTheDocument();
    });

    it('leaves a gap out rather than writing it as a zero', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            {
              name: 'Q1',
              data: [
                { x: 1, y: 1 },
                { x: 2, y: null }
              ]
            }
          ]}
        />
      );

      const table = screen.getByRole('table', { name: 'Spend' });

      await expect.element(table).toBeInTheDocument();

      const cells = [...table.element().querySelectorAll('tbody tr')].map((row) =>
        [...row.querySelectorAll('td')].map((cell) => cell.textContent?.trim())
      );

      expect(cells).toEqual([
        ['1', '1'],
        ['2', '']
      ]);
    });

    it('writes x and z as numbers of their own rather than through format', async () => {
      const screen = await render(
        <ScatterChart
          label="Cities"
          format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
          series={[
            {
              name: 'A',
              data: [
                { x: 24000, y: 1200, z: 5000 },
                { x: 0.1 + 0.2, y: 10 }
              ]
            }
          ]}
        />
      );

      await expect.element(screen.getByRole('cell', { name: '24,000' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '0.3' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '5,000' })).toBeInTheDocument();
    });

    it('passes format through to the values', async () => {
      const screen = await render(
        <ScatterChart
          label="Revenue"
          format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
          series={[{ name: 'Q1', data: [{ x: 1, y: 1200 }] }]}
        />
      );

      await expect.element(screen.getByRole('cell', { name: '$1,200' })).toBeInTheDocument();
    });

    // The table reads the frame's own formatter rather than building a second
    // one, so a number in it is written the way the axis and the tooltip write
    // it. A scatter with no `format` used to be the one chart whose table
    // disagreed with its own picture.
    it('writes a value the way the rest of the chart writes it', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: [{ x: 1, y: 24000 }] }]} />
      );

      await expect.element(screen.getByRole('cell', { name: '24K' })).toBeInTheDocument();
    });

    // A row per point, so a cloud of thousands is most of what the chart puts
    // in the document. Past five hundred the header is written at once and the
    // rows follow once the browser is idle.
    it('writes its rows after the first paint past five hundred points', async () => {
      const cloud = (offset: number) =>
        Array.from({ length: 300 }, (_, index) => ({ x: index + offset, y: index % 50 }));
      const chart = (
        <ScatterChart
          label="Spend"
          series={[
            { name: 'A', data: cloud(0) },
            { name: 'B', data: cloud(1000) }
          ]}
        />
      );
      const html = new DOMParser().parseFromString(renderToString(chart), 'text/html');

      expect(html.querySelectorAll('thead th')).toHaveLength(3);
      expect(html.querySelectorAll('tbody tr')).toHaveLength(0);

      const screen = await render(chart);
      const table = screen.getByRole('table', { name: 'Spend' });

      await expect
        .poll(() => table.element().querySelectorAll('tbody tr').length, { timeout: 5000 })
        .toBe(600);

      const names = [...table.element().querySelectorAll('tbody th')].map((th) => th.textContent);

      expect(names.slice(298, 302)).toEqual(['A', 'A', 'B', 'B']);
    });

    it('writes every row into the server HTML at five hundred points', () => {
      const html = renderToString(
        <ScatterChart
          label="Spend"
          series={[
            {
              name: 'A',
              data: Array.from({ length: 500 }, (_, index) => ({ x: index, y: index }))
            }
          ]}
        />
      );

      expect(
        new DOMParser().parseFromString(html, 'text/html').querySelectorAll('tbody tr')
      ).toHaveLength(500);
    });
  });

  describe('tooltip', () => {
    it('opens on the mark nearest the pointer and names its series', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          height={200}
          yAxis={{ hidden: true }}
          xAxis={{ hidden: true }}
          series={[
            { name: 'High', data: [{ x: 50, y: 100 }] },
            { name: 'Low', data: [{ x: 50, y: 0 }] }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      // The two marks share an x, so the higher of them is the one nearer the
      // top of the plot — and that is the one the pointer is put on.
      const [high] = markCentres(plot.element()).sort((a, b) => a.y - b.y);

      await plot.hover({ position: high });

      // The readout, which is what a screen reader is given, and the panel,
      // which is what everybody else sees. The panel carries no role of its
      // own — it is inside the chart's `role="img"`, where a role would be
      // announced to nobody — so it is reached by its data attribute.
      const status = screen.getByRole('status');

      await expect.element(status).toBeInTheDocument();
      expect(status.element().textContent).toContain('High');
      expect(document.querySelectorAll('[data-neba-tooltip] li').length).toBe(1);
    });

    it('does not re-render for every pixel the pointer moves over one mark', async () => {
      let commits = 0;
      const screen = await render(
        <Profiler id="chart" onRender={() => (commits += 1)}>
          <ScatterChart
            label="Spend"
            height={200}
            xAxis={{ hidden: true }}
            yAxis={{ hidden: true }}
            series={[{ name: 'Q1', data: [{ x: 50, y: 50 }] }]}
          />
        </Profiler>
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const host = plot.element();
      const rect = host.getBoundingClientRect();
      const [mark] = markCentres(host);
      // Down the value axis, which is the offset `item` mode over a column reads.
      const move = (dy: number) =>
        host.dispatchEvent(
          new PointerEvent('pointermove', {
            bubbles: true,
            clientX: rect.left + mark.x,
            clientY: rect.top + mark.y + dy
          })
        );

      move(0);
      // The tooltip rather than the status region, which is always there: a
      // `pointermove` is not a discrete event, so React commits it a moment
      // later, and on a slow runner that commit landed after the count began.
      await expect.poll(() => document.querySelector('[data-neba-tooltip]')).not.toBeNull();
      await new Promise((resolve) => setTimeout(resolve, 50));

      const before = commits;

      for (let dy = 1; dy <= 8; dy += 1) {
        move(dy);
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      expect(commits).toBe(before);
    });

    it('says nothing when the pointer is nowhere near a mark', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          height={200}
          series={[{ name: 'Q1', data: [{ x: 0, y: 0 }] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const [mark] = markCentres(plot.element());

      // Well past the hit radius, which tops out at the mark's own size plus 24.
      await plot.hover({ position: { x: mark.x, y: mark.y - 80 } });

      // The region stays in the document with nothing in it. A live region
      // that is mounted only once it has something to say is a live region
      // assistive technology was not watching when the change arrived.
      expect(screen.getByRole('status').element().textContent).toBe('');
      expect(document.querySelector('[data-neba-tooltip]')).toBeNull();
    });

    it('draws no crosshair', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          height={200}
          xAxis={{ hidden: true }}
          yAxis={{ hidden: true }}
          series={[{ name: 'Q1', data: [{ x: 50, y: 50 }] }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      const before = plot.element().querySelectorAll('line').length;

      await plot.hover({ position: markCentres(plot.element())[0] });
      await expect.element(screen.getByRole('status')).toBeInTheDocument();

      expect(plot.element().querySelectorAll('line').length).toBe(before);
    });

    it('is not reachable when it is turned off', async () => {
      const screen = await render(
        <ScatterChart label="Spend" tooltip={false} series={[{ name: 'Q1', data: CLOUD }]} />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();

      await plot.hover({ position: { x: 60, y: 60 } });

      expect(screen.getByRole('status').query()).toBeNull();
    });
  });

  describe('legend', () => {
    it('is left off for a single series', async () => {
      const screen = await render(
        <ScatterChart label="Spend" series={[{ name: 'Q1', data: CLOUD }]} />
      );

      await expect.element(screen.getByRole('img', { name: 'Spend' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Q1' }).query()).toBeNull();
    });

    it('hides a series when its entry is clicked', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'Q1', data: CLOUD },
            { name: 'Q2', data: BUBBLES }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      expect(markCount(plot.element())).toBe(7);

      await screen.getByRole('button', { name: 'Q2' }).click();

      await expect
        .element(screen.getByRole('button', { name: 'Q2' }))
        .toHaveAttribute('aria-pressed', 'false');
      expect(markCount(plot.element())).toBe(4);
    });

    // A mark that fades on its own is a transition of its own, and a plot of
    // three thousand dots started three thousand of them on a legend hover.
    it('fades a series of dots as one group', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'Q1', data: CLOUD },
            { name: 'Q2', data: CLOUD.map((point) => ({ ...point, y: point.y + 5 })) }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      await screen.getByRole('button', { name: 'Q2' }).hover();

      const marks = marksOf(plot.element());
      const groups = [...new Set(marks.map((mark) => mark.parentElement))];

      await expect
        .poll(() => groups.map((group) => group?.getAttribute('opacity')))
        .toEqual(['0.28', '1']);
      expect(marks.every((mark) => !mark.hasAttribute('opacity'))).toBe(true);
    });

    // Bubbles are painted largest first across every series, so a group per
    // series would reorder them; each one keeps its own fade instead.
    it('fades each mark on its own once the chart has bubbles', async () => {
      const screen = await render(
        <ScatterChart
          label="Spend"
          series={[
            { name: 'Q1', data: CLOUD },
            { name: 'Q2', data: BUBBLES }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Spend' });

      await expect.element(plot).toBeInTheDocument();
      await screen.getByRole('button', { name: 'Q2' }).hover();

      const marks = marksOf(plot.element());

      await expect
        .poll(() => marks.filter((mark) => mark.getAttribute('opacity') === '0.28').length)
        .toBe(4);
      expect(new Set(marks.map((mark) => mark.parentElement)).size).toBe(1);
      // Still largest first.
      expect(markRadii(plot.element())[0]).toBeGreaterThan(markRadii(plot.element())[6]);
    });
  });
});
