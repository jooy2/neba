import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { PieChart } from 'neba';

const PLANS = ['Free', 'Pro', 'Team'];

describe('PieChart', () => {
  describe('rendering', () => {
    it('draws one arc per slice', async () => {
      const screen = await render(
        <PieChart label="Accounts by plan" categories={PLANS} data={[50, 30, 20]} />
      );

      const plot = screen.getByRole('img', { name: 'Accounts by plan' });

      await expect.element(plot).toBeInTheDocument();
      expect(plot.element().querySelectorAll('path').length).toBe(3);
    });

    it('leaves out a slice with no value', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, null, 20]} />
      );

      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();
      expect(plot.element().querySelectorAll('path').length).toBe(2);
    });

    // The absolute value was drawn, so −20 became a fifth of the pie.
    it('draws no slice for a negative value and keeps it in the table', async () => {
      const screen = await render(
        <PieChart label="Balance" categories={PLANS} data={[50, -20, 30]} />
      );
      const plot = screen.getByRole('img', { name: 'Balance' });

      await expect.element(plot).toBeInTheDocument();
      expect(plot.element().querySelectorAll('path').length).toBe(2);
      await expect.element(screen.getByRole('cell', { name: '-20' })).toBeInTheDocument();
    });

    it('names every slice in its table', async () => {
      const screen = await render(
        <PieChart label="Accounts by plan" categories={PLANS} data={[50, 30, 20]} />
      );

      await expect
        .element(screen.getByRole('table', { name: 'Accounts by plan' }))
        .toBeInTheDocument();
      await expect.element(screen.getByRole('rowheader', { name: 'Pro' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '30' })).toBeInTheDocument();
    });

    it('takes a slice’s name off its own point', async () => {
      const screen = await render(
        <PieChart
          label="Outcomes"
          data={[
            { x: 'Passed', y: 90 },
            { x: 'Failed', y: 10 }
          ]}
        />
      );

      await expect.element(screen.getByRole('button', { name: 'Passed' })).toBeInTheDocument();
    });

    it('shows the empty state when everything is zero', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[0, 0, 0]} empty="Nothing to show" />
      );

      await expect.element(screen.getByText('Nothing to show')).toBeInTheDocument();
      expect(screen.getByRole('table').query()).toBeNull();
    });

    // A server render has no width, and the pie said "Nothing here" there and
    // left its table, its description and its tab stop out of the HTML.
    it('writes its table, its description and its tab stop into a server render', () => {
      const html = renderToString(
        <PieChart
          label="Accounts by plan"
          shape="donut"
          center="100 accounts"
          categories={PLANS}
          data={[50, 30, 20]}
        />
      );
      const page = new DOMParser().parseFromString(html, 'text/html');
      const plot = page.querySelector('[role="img"]');
      const described = page.getElementById(plot?.getAttribute('aria-describedby') ?? '');

      expect(html).not.toContain('Nothing here');
      expect(page.querySelector('table caption')?.textContent).toBe('Accounts by plan');
      expect(page.querySelectorAll('tbody tr')).toHaveLength(3);
      expect(plot?.getAttribute('tabindex')).toBe('0');
      expect(described?.textContent).toContain('20');
      expect(plot?.textContent).toBe('100 accounts');
    });

    it('draws its slices once the server render has hydrated', async () => {
      const element = (
        <div style={{ width: 320 }}>
          <PieChart
            label="Accounts"
            shape="donut"
            center="100"
            categories={PLANS}
            data={[50, 30, 20]}
          />
        </div>
      );
      const host = document.createElement('div');

      host.innerHTML = renderToString(element);
      document.body.append(host);

      const recoverable = vi.fn();
      const root = hydrateRoot(host, element, { onRecoverableError: recoverable });

      try {
        await vi.waitFor(() => expect(host.querySelectorAll('svg path')).toHaveLength(3));
        expect(recoverable).not.toHaveBeenCalled();
        // Contained rather than equal: a pointer an earlier file left over the
        // chart opens a reading, whose words are inside the picture too.
        expect(host.querySelector('[role="img"]')?.textContent).toContain('100');
      } finally {
        root.unmount();
        host.remove();
      }
    });

    it('reflects changed data on re-render', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );

      await expect.element(screen.getByRole('cell', { name: '30' })).toBeInTheDocument();

      await screen.rerender(<PieChart label="Accounts" categories={PLANS} data={[50, 45, 20]} />);

      await expect.element(screen.getByRole('cell', { name: '45' })).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('names itself when no label was given', async () => {
      const screen = await render(<PieChart categories={PLANS} data={[50, 30, 20]} />);

      await expect.element(screen.getByRole('img', { name: 'Chart' })).toBeInTheDocument();
    });

    it('keeps the readout outside the picture', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );

      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();

      // `role="img"` is a leaf: everything under it is cut out of the
      // accessibility tree, so a live region in there would announce to nobody.
      const status = screen.getByRole('status');

      await expect.element(status).toBeInTheDocument();
      expect(plot.element().contains(status.element())).toBe(false);
    });

    it('is described by the slice count and range rather than by its table', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );

      await expect
        .element(screen.getByRole('img', { name: 'Accounts' }))
        .toHaveAccessibleDescription('Data points: 3. Range: 20 to 50.');
    });

    // The docs promised Escape, Home and End; only the arrows existed.
    it('jumps to the ends with Home and End and lets go with Escape', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });
      const status = screen.getByRole('status');

      // A mouse left over the plot by an earlier test would pick a slice of its own.
      await userEvent.unhover(plot);
      plot.element().focus();

      await userEvent.keyboard('{End}');
      await expect.element(status).toMatchTextContent(PLANS[2]);

      await userEvent.keyboard('{Home}');
      await expect.element(status).toMatchTextContent(PLANS[0]);

      await userEvent.keyboard('{Escape}');
      await expect.element(status).toBeEmptyDOMElement();
    });

    // `-1 - 1` wrapped to the second-to-last slice.
    it('starts the left arrow at the last slice', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });
      const status = screen.getByRole('status');

      await userEvent.unhover(plot);
      plot.element().focus();

      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(status).toMatchTextContent(PLANS[2]);
    });

    it('leaves the slices alone under the arrow keys when the tooltip is off', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} tooltip={false} />
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.poll(() => plot.element().querySelectorAll('path').length).toBe(3);
      await userEvent.unhover(plot);
      plot.element().focus();

      await userEvent.keyboard('{ArrowRight}');

      const dimmed = [...plot.element().querySelectorAll('path')].filter(
        (path) => path.getAttribute('opacity') !== '1'
      );
      expect(dimmed).toHaveLength(0);
    });

    it('keeps a tapped slice until a press lands elsewhere', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();

      const slice = plot.element().querySelector('path');

      expect(slice).not.toBeNull();

      const touch = (type: string, target: Element) =>
        target.dispatchEvent(
          new PointerEvent(type, { bubbles: true, pointerType: 'touch', isPrimary: true })
        );

      touch('pointerover', slice!);
      touch('pointerdown', slice!);
      touch('pointerup', slice!);
      touch('pointerout', slice!);

      const status = screen.getByRole('status');

      await expect.element(status).toMatchTextContent(PLANS[0]);

      touch('pointerdown', document.body);

      await expect.element(status).toBeEmptyDOMElement();
    });

    // The hidden table was handed new arrays and, with `format` written inline,
    // a new formatter on every render, so each step of the readout wrote every
    // row of it again.
    it('writes no table cell again as the readout moves from one slice to the next', async () => {
      const data = Array.from({ length: 30 }, (_, index) => index + 1);
      const screen = await render(
        <PieChart label="Accounts" data={data} format={{ maximumFractionDigits: 1 }} />
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });
      const status = screen.getByRole('status');

      await expect.poll(() => plot.element().querySelectorAll('path').length).toBe(30);
      await userEvent.unhover(plot);
      plot.element().focus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(status).not.toBeEmptyDOMElement();

      const before = status.element().textContent;
      // `format` is a getter that hands back a bound function, so each number
      // the chart writes is one read of it.
      const formats = vi.spyOn(Intl.NumberFormat.prototype as { format: unknown }, 'format', 'get');

      try {
        await userEvent.keyboard('{ArrowRight}');
        await expect.poll(() => status.element().textContent).not.toBe(before);

        // The readout's number and the summary's, and no more: the table's
        // thirty rows written again would be thirty.
        expect(formats.mock.calls.length).toBeLessThan(10);
      } finally {
        formats.mockRestore();
      }
    });
  });

  describe('shape', () => {
    it('cuts a hole for a donut and none for a pie', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );

      const pie = screen
        .getByRole('img', { name: 'Accounts' })
        .element()
        .querySelector('path')
        ?.getAttribute('d');

      await screen.rerender(
        <PieChart label="Accounts" shape="donut" categories={PLANS} data={[50, 30, 20]} />
      );

      const donut = screen
        .getByRole('img', { name: 'Accounts' })
        .element()
        .querySelector('path')
        ?.getAttribute('d');

      // A pie's slice runs to the centre and back; a donut's runs along a
      // second, inner arc instead — so the donut path has two arcs in it.
      expect((pie?.match(/A/g) ?? []).length).toBe(1);
      expect((donut?.match(/A/g) ?? []).length).toBe(2);
    });

    it('draws a semicircle rather than a full one', async () => {
      const screen = await render(
        <PieChart label="Accounts" shape="semi" data={[{ x: 'All', y: 100 }]} />
      );

      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();
      // A single slice sweeping 180° is one arc, not the two a full circle
      // has to be split into.
      expect(
        (plot.element().querySelector('path')?.getAttribute('d')?.match(/A/g) ?? []).length
      ).toBe(2);
    });
  });

  describe('hole and gap', () => {
    it('opens a hole in a pie, and widens the one a donut has', async () => {
      const screen = await render(
        <PieChart label="Accounts" hole={0.4} categories={PLANS} data={[50, 30, 20]} />
      );

      const first = () =>
        screen.getByRole('img', { name: 'Accounts' }).element().querySelector('path');

      await expect.element(screen.getByRole('img', { name: 'Accounts' })).toBeInTheDocument();

      // A ring rather than a wedge: two arcs, the same shape a donut draws.
      expect((first()?.getAttribute('d')?.match(/A/g) ?? []).length).toBe(2);

      const narrow = first()?.getAttribute('d');

      await screen.rerender(
        <PieChart label="Accounts" hole={0.8} categories={PLANS} data={[50, 30, 20]} />
      );

      expect(first()?.getAttribute('d')).not.toBe(narrow);
    });

    it('is clamped rather than inverted by a hole of 1', async () => {
      const screen = await render(
        <PieChart label="Accounts" hole={1} categories={PLANS} data={[50, 30, 20]} />
      );

      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();
      expect(
        (plot.element().querySelector('path')?.getAttribute('d')?.match(/A/g) ?? []).length
      ).toBe(2);
    });

    // A slice with nothing beside it was still parted from itself, which cut a
    // notch into the ring where it starts.
    it('draws a slice that is alone as a whole ring', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, null, 0]} />
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();

      const d = plot.element().querySelector('path')?.getAttribute('d') ?? '';

      // A whole circle is two half-arcs; a wedge runs in from the centre on
      // a straight line.
      expect(d.match(/A/g)).toHaveLength(2);
      expect(d).not.toContain('L');
    });

    it('parts the slices further, and closes the gap at zero', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );

      const paths = () => [
        ...screen.getByRole('img', { name: 'Accounts' }).element().querySelectorAll('path')
      ];

      await expect.element(screen.getByRole('img', { name: 'Accounts' })).toBeInTheDocument();

      const standard = paths().map((path) => path.getAttribute('d'));

      await screen.rerender(
        <PieChart label="Accounts" gap={10} categories={PLANS} data={[50, 30, 20]} />
      );

      const wide = paths().map((path) => path.getAttribute('d'));

      await screen.rerender(
        <PieChart label="Accounts" gap={0} categories={PLANS} data={[50, 30, 20]} />
      );

      const closed = paths().map((path) => path.getAttribute('d'));

      expect(wide).not.toEqual(standard);
      expect(closed).not.toEqual(standard);
      expect(closed).toHaveLength(3);
    });
  });

  describe('legend', () => {
    it('hides a slice when its entry is clicked', async () => {
      const screen = await render(
        <PieChart label="Accounts" categories={PLANS} data={[50, 30, 20]} />
      );

      const entry = screen.getByRole('button', { name: 'Pro' });

      await entry.click();

      await expect.element(entry).toHaveAttribute('aria-pressed', 'false');

      const plot = screen.getByRole('img', { name: 'Accounts' });

      expect(plot.element().querySelectorAll('path').length).toBe(2);
    });
  });

  describe('valueLabels', () => {
    it('writes each slice’s share on it', async () => {
      const screen = await render(
        <PieChart
          label="Accounts"
          valueLabels="all"
          size="xl"
          categories={['Half', 'Quarter', 'Quarter again']}
          data={[50, 25, 25]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      expect(texts).toContain('50%');
      expect(texts).toContain('25%');
    });

    // Every share was written in the surface colour, which is about 4:1 on the
    // light theme's slots and vanishes on a caller's pale slice.
    it('writes each share in the ink its slice reads best under', async () => {
      const screen = await render(
        <PieChart
          label="Accounts"
          valueLabels="all"
          size="xl"
          categories={['Slot', 'Yellow', 'Navy']}
          data={[50, { y: 25, color: '#ffe066' }, { y: 25, color: '#1e2a5a' }]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();

      const fills = [...plot.element().querySelectorAll('text')].map((t) => t.getAttribute('fill'));

      expect(fills).toEqual(['var(--neba-chart-on-1)', '#000000', '#ffffff']);
    });
  });

  // A string `height` is any CSS length, as the type says, and it used to draw
  // nothing or be ignored.
  describe('a CSS length as the height', () => {
    it('draws at the height the length comes to', async () => {
      const screen = await render(
        <div style={{ width: 320, fontSize: 16 }}>
          <PieChart label="Accounts" height="10rem" categories={PLANS} data={[50, 30, 20]} />
        </div>
      );
      const plot = screen.getByRole('img', { name: 'Accounts' });

      await expect.element(plot).toBeInTheDocument();
      await expect
        .poll(() => plot.element().querySelector('svg')?.getAttribute('viewBox')?.split(' ')[3])
        .toBe('160');
    });
  });

  describe('export', () => {
    // The file is the caller's numbers: a negative slice that is not drawn is
    // still in it, and a missing one is an empty cell rather than a zero.
    it('writes a row per slice, with the value it was given', async () => {
      const onExport = vi.fn();
      const screen = await render(
        <PieChart
          label="Balance"
          exportable
          onExport={onExport}
          categories={PLANS}
          data={[50, -20, null]}
        />
      );

      await screen.getByRole('button', { name: 'Export Balance as CSV' }).click();
      await expect.poll(() => onExport.mock.calls.length).toBe(1);

      const lines = (onExport.mock.calls[0][0] as string).replace('\uFEFF', '').split('\r\n');

      expect(lines.slice(0, 4)).toEqual([',Balance', 'Free,50', 'Pro,-20', 'Team,']);
    });
  });
});
