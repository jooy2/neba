import { describe, expect, it, vi } from 'vitest';
import { TimelineChart } from 'neba';
import { ko, registerMessages } from 'neba/locales';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';

registerMessages('ko', ko);

const at = (iso: string) => new Date(iso);

/** Two rows, three spans, all inside one quarter. */
const PLAN = [
  {
    name: 'Design',
    data: [
      { start: at('2026-03-02T00:00:00'), end: at('2026-03-16T00:00:00'), label: 'Wireframes' },
      { start: at('2026-03-16T00:00:00'), end: at('2026-04-06T00:00:00'), label: 'Visual' }
    ]
  },
  {
    name: 'Build',
    data: [{ start: at('2026-04-06T00:00:00'), end: at('2026-05-18T00:00:00'), label: 'API' }]
  }
];

const bars = (plot: Element) => [...plot.querySelectorAll('rect')];

/**
 * A chart is measured before it draws, so nothing reaches the DOM until the
 * host element has a width — `expect.element` retries, which is what makes
 * these assertions stable.
 */
describe('TimelineChart', () => {
  describe('rendering', () => {
    it('exposes the plot as an image with its label', async () => {
      const screen = await render(<TimelineChart label="Release plan" series={PLAN} />);

      await expect.element(screen.getByRole('img', { name: 'Release plan' })).toBeInTheDocument();
    });

    // The frame would count its filler series, a one per row, which says
    // nothing about time.
    it('is described by its span count and when the first starts and the last ends', async () => {
      const screen = await render(<TimelineChart label="Plan" series={PLAN} />);

      await expect
        .element(screen.getByRole('img', { name: 'Plan' }))
        .toHaveAccessibleDescription(/^Data points: 3\. Range: Mar.* to May.*\.$/);
    });

    // The axis was solved from the spans alone, so a deadline past the last one
    // was drawn off the plot, where nobody could see it.
    it('widens the time axis to hold a reference past the spans', async () => {
      const deadline = at('2026-08-03T00:00:00').getTime();
      const screen = await render(
        <TimelineChart
          label="Plan"
          series={PLAN}
          references={[{ value: deadline, label: 'Deadline' }]}
        />
      );
      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((node) => node.textContent);

      expect(texts).toContain('Deadline');
      // The spans end in May; an axis that stops there has no July on it.
      expect(texts).toContain('Jul');
    });

    it('takes no brush, which it could only cut by row', async () => {
      const screen = await render(
        // @ts-expect-error a timeline's spans run past a window cut by row
        <TimelineChart label="Plan" series={PLAN} brush />
      );

      await expect.element(screen.getByRole('img', { name: 'Plan' })).toBeInTheDocument();
      expect(screen.getByRole('slider').query()).toBeNull();
    });

    it('takes no format, since everything it writes is a time', async () => {
      const screen = await render(
        // @ts-expect-error the axis, the tooltip and the table write times
        <TimelineChart label="Plan" series={PLAN} format={{ style: 'percent' }} />
      );

      await expect.element(screen.getByRole('img', { name: 'Plan' })).toBeInTheDocument();
      expect(screen.container.textContent).not.toContain('%');
    });

    it('draws one bar per span', async () => {
      const screen = await render(<TimelineChart label="Plan" series={PLAN} />);

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();
      expect(bars(plot.element()).length).toBe(3);
    });

    it('starts each bar at its own date rather than at a baseline', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          min={at('2026-03-01T00:00:00')}
          max={at('2026-05-01T00:00:00')}
          series={[
            {
              name: 'Row',
              data: [
                { start: at('2026-03-01T00:00:00'), end: at('2026-03-15T00:00:00') },
                { start: at('2026-04-01T00:00:00'), end: at('2026-04-15T00:00:00') }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const [first, second] = bars(plot.element()).map((rect) => ({
        x: Number(rect.getAttribute('x')),
        width: Number(rect.getAttribute('width'))
      }));

      // The second span is a month later and the same fortnight long, so it is
      // to the right of the first and no wider. A chart growing both from a
      // shared baseline would make the second one twice the length.
      expect(second.x).toBeGreaterThan(first.x + first.width);
      expect(second.width).toBeCloseTo(first.width, 0);
    });

    it('draws a backwards span the right way round', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          series={[
            {
              name: 'Row',
              data: [{ start: at('2026-03-15T00:00:00'), end: at('2026-03-01T00:00:00') }]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();
      expect(Number(bars(plot.element())[0].getAttribute('width'))).toBeGreaterThan(1);
    });

    it('reflects a changed series on re-render', async () => {
      const screen = await render(<TimelineChart label="Plan" series={PLAN} />);

      await expect.element(screen.getByRole('rowheader', { name: 'Build' })).toBeInTheDocument();

      await screen.rerender(<TimelineChart label="Plan" series={[{ ...PLAN[1], name: 'Ship' }]} />);

      await expect.element(screen.getByRole('rowheader', { name: 'Ship' })).toBeInTheDocument();
      expect(screen.getByRole('rowheader', { name: 'Build' }).query()).toBeNull();
    });

    it('shows the empty state when no row has a span', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          empty="Nothing scheduled"
          series={[{ name: 'Design', data: [] }]}
        />
      );

      await expect.element(screen.getByText('Nothing scheduled')).toBeInTheDocument();
      expect(screen.getByRole('table').query()).toBeNull();
    });

    it('resolves a colour family on a span', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          series={[
            {
              name: 'Row',
              data: [
                {
                  start: at('2026-03-01T00:00:00'),
                  end: at('2026-03-15T00:00:00'),
                  color: 'success'
                }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();
      // Not the literal word, which an SVG renders as black.
      expect(bars(plot.element())[0].getAttribute('fill')).toBe('var(--neba-success-accent)');
    });

    it('gives overlapping spans a lane each rather than stacking them', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          height={200}
          series={[
            {
              name: 'Row',
              data: [
                { start: at('2026-03-01T00:00:00'), end: at('2026-03-20T00:00:00') },
                { start: at('2026-03-10T00:00:00'), end: at('2026-03-30T00:00:00') }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const [first, second] = bars(plot.element()).map((rect) => ({
        y: Number(rect.getAttribute('y')),
        height: Number(rect.getAttribute('height'))
      }));

      // Two lanes: they do not sit at the same height, and neither covers the
      // other. Drawn on top of each other, two facts become one smudge.
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
    });

    it('leaves a row whose spans do not overlap in one lane', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          height={200}
          series={[
            {
              name: 'Row',
              data: [
                { start: at('2026-03-01T00:00:00'), end: at('2026-03-10T00:00:00') },
                { start: at('2026-03-10T00:00:00'), end: at('2026-03-20T00:00:00') }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const [first, second] = bars(plot.element()).map((rect) => ({
        y: Number(rect.getAttribute('y')),
        height: Number(rect.getAttribute('height'))
      }));

      expect(second.y).toBe(first.y);
      expect(second.height).toBe(first.height);
    });

    it('shows no legend — the rows are the axis', async () => {
      const screen = await render(<TimelineChart label="Plan" series={PLAN} />);

      await expect.element(screen.getByRole('img', { name: 'Plan' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Design' }).query()).toBeNull();
    });
  });

  describe('the time axis', () => {
    it('ticks where a calendar ticks, not on a 1-2-5 step', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          locale="en-GB"
          min={at('2026-01-01T00:00:00')}
          max={at('2026-07-01T00:00:00')}
          series={PLAN}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      // Month starts, with the year named once — an axis inside one year needs
      // it on the first tick and nowhere else. And nothing anywhere that is a
      // raw count of milliseconds, which is what a 1-2-5 step would produce.
      expect(texts).toContain('Jan 2026');
      expect(texts.filter((text) => text?.includes('2026')).length).toBe(1);
      expect(texts.some((text) => /^[\d,]{10,}$/.test(text ?? ''))).toBe(false);
    });

    it('names the year on every tick once the axis crosses one', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          locale="en-GB"
          min={at('2025-10-01T00:00:00')}
          max={at('2026-04-01T00:00:00')}
          series={PLAN}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      const dates = texts.filter((text) => /\b(Oct|Nov|Dec|Jan|Feb|Mar|Apr)\b/.test(text ?? ''));

      // Whichever of them the stride keeps, each one says which year it is in.
      expect(dates.length).toBeGreaterThan(1);
      expect(dates.every((text) => /20\d{2}/.test(text ?? ''))).toBe(true);
      expect(texts).toContain('Oct 2025');
    });

    it('names the rows down the side', async () => {
      const screen = await render(<TimelineChart label="Plan" series={PLAN} />);

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      expect(texts).toContain('Design');
      expect(texts).toContain('Build');
    });

    it('takes a tickFormat of its own on yAxis, the value axis', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          min={at('2026-01-01T00:00:00')}
          max={at('2026-07-01T00:00:00')}
          yAxis={{ tickFormat: (value) => `w${new Date(Number(value)).getMonth() + 1}` }}
          series={PLAN}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const texts = [...plot.element().querySelectorAll('text')].map((t) => t.textContent);

      expect(texts).toContain('w1');
      expect(texts).not.toContain('Jan 2026');
    });
  });

  describe('the table', () => {
    it('gives every span a row of its own, under its row name', async () => {
      const screen = await render(<TimelineChart label="Plan" locale="en-GB" series={PLAN} />);

      const table = screen.getByRole('table', { name: 'Plan' });

      await expect.element(table).toBeInTheDocument();
      expect(table.element().querySelectorAll('tbody tr').length).toBe(3);
      await expect.element(screen.getByRole('columnheader', { name: 'Start' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: 'Wireframes' })).toBeInTheDocument();
    });

    // A row per span, so a plan of hundreds of tasks is written after the
    // first paint rather than into the server's HTML.
    it('writes its rows after the first paint past five hundred spans', async () => {
      const day = 24 * 60 * 60 * 1000;
      const start = at('2026-01-05T00:00:00').getTime();
      const plan = Array.from({ length: 3 }, (_, row) => ({
        name: `Team ${row + 1}`,
        data: Array.from({ length: 200 }, (_, index) => ({
          start: new Date(start + index * day),
          end: new Date(start + (index + 1) * day)
        }))
      }));
      const html = new DOMParser().parseFromString(
        renderToString(<TimelineChart label="Plan" locale="en-GB" series={plan} />),
        'text/html'
      );

      expect(html.querySelectorAll('thead th')).toHaveLength(3);
      expect(html.querySelectorAll('tbody tr')).toHaveLength(0);

      const screen = await render(<TimelineChart label="Plan" locale="en-GB" series={plan} />);
      const table = screen.getByRole('table', { name: 'Plan' });

      await expect
        .poll(() => table.element().querySelectorAll('tbody tr').length, { timeout: 5000 })
        .toBe(600);

      const names = [...table.element().querySelectorAll('tbody th')].map((th) => th.textContent);

      expect(names.slice(199, 201)).toEqual(['Team 1', 'Team 2']);
    });

    // Written at the axis unit, a fortnight on a year-long axis was
    // `Mar 2026 – Mar 2026`.
    it('writes a span to the day on an axis that ticks in months', async () => {
      const screen = await render(
        <TimelineChart
          label="Year"
          locale="en-GB"
          series={[
            {
              name: 'Design',
              data: [{ start: at('2026-03-02T00:00:00'), end: at('2026-03-16T00:00:00') }]
            },
            {
              name: 'Build',
              data: [{ start: at('2026-01-05T00:00:00'), end: at('2026-12-20T00:00:00') }]
            }
          ]}
        />
      );

      await expect.element(screen.getByRole('table', { name: 'Year' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '2 Mar 2026' })).toBeInTheDocument();
    });

    it('writes a span to the minute on an axis that ticks in hours', async () => {
      const screen = await render(
        <TimelineChart
          label="Day"
          locale="en-GB"
          series={[
            {
              name: 'Standup',
              data: [{ start: at('2026-03-02T09:00:00'), end: at('2026-03-02T09:15:00') }]
            },
            {
              name: 'Review',
              data: [{ start: at('2026-03-02T14:00:00'), end: at('2026-03-02T16:30:00') }]
            }
          ]}
        />
      );

      await expect.element(screen.getByRole('table', { name: 'Day' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '09:15' })).toBeInTheDocument();
      await expect.element(screen.getByRole('cell', { name: '16:30' })).toBeInTheDocument();
    });

    // Written to the day, a two-hour meeting on an axis that ticks in days read
    // as starting and ending on the same moment.
    it('writes every span with its time once one starts or ends away from midnight', async () => {
      const screen = await render(
        <TimelineChart
          label="Week"
          locale="en-GB"
          series={[
            {
              name: 'Build',
              data: [{ start: at('2026-03-02T00:00:00'), end: at('2026-03-09T00:00:00') }]
            },
            {
              name: 'Meeting',
              data: [{ start: at('2026-03-03T09:00:00'), end: at('2026-03-03T11:00:00') }]
            }
          ]}
        />
      );
      const table = screen.getByRole('table', { name: 'Week' });

      await expect.element(table).toBeInTheDocument();

      const cells = [...table.element().querySelectorAll('tbody td')].map(
        (cell) => cell.textContent
      );

      expect(cells[0]).toMatch(/2 Mar 2026.*00:00/);
      expect(cells[2]).toMatch(/3 Mar 2026.*09:00/);
      expect(cells[3]).toMatch(/3 Mar 2026.*11:00/);
    });

    // A named reference went through the number format, so a screen reader
    // heard a deadline as a compacted count of milliseconds since 1970.
    it('writes a named reference as a date in the list under the table', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          locale="en-GB"
          series={PLAN}
          references={[{ value: at('2026-08-03T00:00:00').getTime(), label: 'Deadline' }]}
        />
      );

      await expect.element(screen.getByRole('table', { name: 'Plan' })).toBeInTheDocument();
      await expect.element(screen.getByText('Deadline: 3 Aug 2026')).toBeInTheDocument();
    });

    it('drops the label column when no span carries one', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          series={[
            {
              name: 'Row',
              data: [{ start: at('2026-03-01T00:00:00'), end: at('2026-03-15T00:00:00') }]
            }
          ]}
        />
      );

      await expect.element(screen.getByRole('columnheader', { name: 'End' })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Label' }).query()).toBeNull();
    });
  });

  // The file was the frame's grid, which for a timeline is each row's name
  // beside the number one.
  describe('export', () => {
    it('writes a row per span, with its two ends as dates', async () => {
      const onExport = vi.fn();
      const screen = await render(
        <TimelineChart label="Plan" exportable onExport={onExport} series={PLAN} />
      );

      await screen.getByRole('button', { name: 'Export Plan as CSV' }).click();
      await expect.poll(() => onExport.mock.calls.length).toBe(1);

      const lines = (onExport.mock.calls[0][0] as string).replace('\uFEFF', '').split('\r\n');
      const iso = (value: string) => new Date(value).toISOString();

      expect(lines.slice(0, 4)).toEqual([
        ',Label,Start,End',
        `Design,Wireframes,${iso('2026-03-02T00:00:00')},${iso('2026-03-16T00:00:00')}`,
        `Design,Visual,${iso('2026-03-16T00:00:00')},${iso('2026-04-06T00:00:00')}`,
        `Build,API,${iso('2026-04-06T00:00:00')},${iso('2026-05-18T00:00:00')}`
      ]);
    });
  });

  describe('the table, in another language', () => {
    it('names its columns in the language it was given', async () => {
      const screen = await render(<TimelineChart label="Plan" locale="ko" series={PLAN} />);

      await expect.element(screen.getByRole('columnheader', { name: '시작' })).toBeInTheDocument();
      await expect.element(screen.getByRole('columnheader', { name: '끝' })).toBeInTheDocument();
      await expect
        .element(screen.getByRole('columnheader', { name: '레이블' }))
        .toBeInTheDocument();
    });
  });

  describe('tooltip', () => {
    it('names the span the pointer is on, and its dates', async () => {
      const screen = await render(
        <TimelineChart label="Plan" locale="en-GB" height={200} series={PLAN} />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const first = bars(plot.element())[0];
      const box = {
        x: Number(first.getAttribute('x')) + Number(first.getAttribute('width')) / 2,
        y: Number(first.getAttribute('y')) + Number(first.getAttribute('height')) / 2
      };

      await plot.hover({ position: box });

      const status = screen.getByRole('status');

      await expect.element(status).toBeInTheDocument();
      expect(status.element().textContent).toContain('Wireframes');
      expect(status.element().textContent).toContain('Design');
      expect(status.element().textContent).toContain('–');
    });

    it('leaves a span outside a pinned min out of the keyboard walk', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          locale="en-GB"
          height={200}
          min={at('2026-03-20T00:00:00')}
          series={PLAN}
        />
      );
      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.poll(() => bars(plot.element()).length).toBeGreaterThan(0);

      plot.element().focus();
      await userEvent.keyboard('{Home}');

      await expect.element(screen.getByRole('status')).toMatchTextContent(/Visual/);
    });

    it('picks the span the pointer is inside, not the one with the nearer centre', async () => {
      const screen = await render(
        <TimelineChart
          label="Plan"
          height={160}
          min={at('2026-01-01T00:00:00')}
          max={at('2026-12-31T00:00:00')}
          series={[
            {
              name: 'Row',
              data: [
                // A long span, and a short one just past its right-hand end.
                {
                  start: at('2026-01-05T00:00:00'),
                  end: at('2026-08-01T00:00:00'),
                  label: 'Long'
                },
                {
                  start: at('2026-08-20T00:00:00'),
                  end: at('2026-09-01T00:00:00'),
                  label: 'Short'
                }
              ]
            }
          ]}
        />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const [long] = bars(plot.element());
      // Just inside the long bar's right-hand end, which is far from its own
      // centre and close to the short bar's.
      const spot = {
        x: Number(long.getAttribute('x')) + Number(long.getAttribute('width')) - 4,
        y: Number(long.getAttribute('y')) + Number(long.getAttribute('height')) / 2
      };

      await plot.hover({ position: spot });

      const status = screen.getByRole('status');

      await expect.element(status).toBeInTheDocument();
      expect(status.element().textContent).toContain('Long');
      expect(status.element().textContent).not.toContain('Short');
    });

    // The frame read a span's index on its row as a row, so `render` was
    // handed the first row's name for the first span of every row.
    it('hands tooltip.render the row the span is on', async () => {
      const draw = vi.fn(() => <div>Panel</div>);
      const screen = await render(
        <TimelineChart label="Plan" height={200} series={PLAN} tooltip={{ render: draw }} />
      );
      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.poll(() => bars(plot.element()).length).toBe(3);

      // The one span on the second row, which is the first span of its row.
      const api = bars(plot.element())[2];

      await plot.hover({
        position: {
          x: Number(api.getAttribute('x')) + Number(api.getAttribute('width')) / 2,
          y: Number(api.getAttribute('y')) + Number(api.getAttribute('height')) / 2
        }
      });

      await expect.element(screen.getByText('Panel')).toBeInTheDocument();
      expect(draw).toHaveBeenLastCalledWith(
        expect.objectContaining({ index: 1, category: 'Build' })
      );
    });

    it('is not reachable when it is turned off', async () => {
      const screen = await render(
        <TimelineChart label="Plan" height={200} tooltip={false} series={PLAN} />
      );

      const plot = screen.getByRole('img', { name: 'Plan' });

      await expect.element(plot).toBeInTheDocument();

      const first = bars(plot.element())[0];

      await plot.hover({
        position: {
          x: Number(first.getAttribute('x')) + 4,
          y: Number(first.getAttribute('y')) + 4
        }
      });

      expect(screen.getByRole('status').query()).toBeNull();
    });
  });
});
