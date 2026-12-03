import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { Meter, NebaProvider } from 'neba';

describe('Meter', () => {
  describe('rendering', () => {
    it('renders a meter carrying its value and range', async () => {
      const screen = await render(<Meter value={40} label="Storage" />);
      const meter = screen.getByRole('meter', { name: 'Storage' });

      await expect.element(meter).toBeInTheDocument();
      await expect.element(meter).toHaveAttribute('aria-valuenow', '40');
      await expect.element(meter).toHaveAttribute('aria-valuemin', '0');
      await expect.element(meter).toHaveAttribute('aria-valuemax', '100');
    });

    it('takes a range of its own', async () => {
      const screen = await render(<Meter value={3} min={0} max={4} label="Seats" />);
      const meter = screen.getByRole('meter');

      await expect.element(meter).toHaveAttribute('aria-valuemax', '4');
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(<Meter value={10} className="my-own-class" />);

      expect(screen.getByRole('meter').element()).toHaveClass('my-own-class');
    });

    it('reflects a changed value on re-render', async () => {
      const screen = await render(<Meter value={10} label="Storage" />);

      await screen.rerender(<Meter value={90} label="Storage" />);

      await expect.element(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '90');
    });
  });

  describe('the bar', () => {
    const bar = (root: Element) =>
      root.querySelector<HTMLElement>('.neba-progress-track > .neba-progress-indicator')!;

    it('carries the hooks the forced-colours block reads', async () => {
      const screen = await render(<Meter value={40} label="Storage" />);

      expect(bar(screen.container)).not.toBeNull();
    });

    it('is as long as the share it writes', async () => {
      const screen = await render(<Meter value={3} max={4} label="Seats" />);

      expect(bar(screen.container).style.width).toBe('75%');
    });

    // Base UI clamps an `Infinity` and a range with no width to a full bar,
    // while the text beside it said 0%.
    it('draws no bar for a reading it cannot place, as its text says', async () => {
      const screen = await render(
        <>
          <Meter value={Number.POSITIVE_INFINITY} label="Unbounded" showValue />
          <Meter value={50} min={100} max={100} label="Empty range" showValue />
        </>
      );

      for (const meter of screen.container.querySelectorAll('[role="meter"]')) {
        expect(bar(meter).style.width).toBe('0%');
        expect(meter.textContent).toContain('0%');
      }
    });
  });

  describe('value text', () => {
    it('does not draw the value unless asked', async () => {
      const screen = await render(<Meter value={40} label="Storage" />);

      expect(screen.getByText('40%').query()).toBeNull();
    });

    it('writes the value as a share of the range', async () => {
      const screen = await render(<Meter value={2} min={0} max={8} showValue />);

      await expect.element(screen.getByText('25%')).toBeInTheDocument();
    });

    it('writes the value through format when it is given one', async () => {
      const screen = await render(
        <Meter
          value={12}
          max={20}
          showValue
          format={{ style: 'unit', unit: 'gigabyte', unitDisplay: 'narrow' }}
        />
      );

      await expect.element(screen.getByText(/12/)).toBeInTheDocument();
      expect(screen.getByText('60%').query()).toBeNull();
    });
  });

  // There was no way to give Base UI a locale, so the value was written in the
  // runtime's language, which a server and a browser do not always share.
  describe('locale', () => {
    it('writes the value in the locale it was given', async () => {
      const screen = await render(
        <Meter
          value={1234.5}
          max={2000}
          showValue
          format={{ maximumFractionDigits: 1 }}
          locale="de-DE"
        />
      );

      await expect.element(screen.getByText('1.234,5')).toBeInTheDocument();
    });

    it('takes the locale from a provider', async () => {
      const screen = await render(
        <NebaProvider defaults={{ locale: 'de-DE' }}>
          <Meter value={1234.5} max={2000} showValue format={{ maximumFractionDigits: 1 }} />
        </NebaProvider>
      );

      await expect.element(screen.getByText('1.234,5')).toBeInTheDocument();
    });

    it('announces the reading it draws', async () => {
      const screen = await render(<Meter value={50} label="Disk" showValue locale="de-DE" />);

      await expect.element(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '50%');
    });
  });

  describe('thresholds', () => {
    const thresholds = [
      { from: 70, color: 'warning' },
      { from: 90, color: 'danger' }
    ] as const;

    it('keeps its own colour below every threshold', async () => {
      const screen = await render(<Meter value={40} thresholds={thresholds} />);
      const element = screen.getByRole('meter').element() as HTMLElement;

      expect(element.style.getPropertyValue('--n-fill')).toBe('var(--neba-primary-fill)');
    });

    it('takes the family of the last threshold it has reached', async () => {
      const screen = await render(<Meter value={75} thresholds={thresholds} />);
      const element = screen.getByRole('meter').element() as HTMLElement;

      expect(element.style.getPropertyValue('--n-fill')).toBe('var(--neba-warning-fill)');
    });

    it('moves on to the next family as the value climbs', async () => {
      const screen = await render(<Meter value={75} thresholds={thresholds} />);

      await screen.rerender(<Meter value={95} thresholds={thresholds} />);

      const element = screen.getByRole('meter').element() as HTMLElement;

      expect(element.style.getPropertyValue('--n-fill')).toBe('var(--neba-danger-fill)');
    });

    it('maps color onto the slots when there are no thresholds', async () => {
      const screen = await render(<Meter value={40} color="success" />);
      const element = screen.getByRole('meter').element() as HTMLElement;

      expect(element.style.getPropertyValue('--n-fill')).toBe('var(--neba-success-fill)');
    });
  });

  /*
   * Base UI's label part told the root its id from a layout effect, so the
   * root was named only in a second commit after every mount and every
   * hydration, and a server render named nothing.
   */
  describe('label', () => {
    it('is named by its label in the server render', () => {
      const html = renderToString(<Meter value={40} label="Storage" />);
      const page = new DOMParser().parseFromString(html, 'text/html');
      const root = page.querySelector('[role="meter"]')!;
      const label = page.getElementById(root.getAttribute('aria-labelledby') ?? '');

      expect(label?.textContent).toBe('Storage');
    });

    it('is named by its label in the commit it mounts in', async () => {
      let commits = 0;
      const screen = await render(
        <React.Profiler id="Meter" onRender={() => (commits += 1)}>
          <Meter value={40} label="Storage" />
        </React.Profiler>
      );

      await expect.element(screen.getByRole('meter', { name: 'Storage' })).toBeInTheDocument();
      expect(commits).toBe(1);
    });

    it("leaves an aria-labelledby of the caller's in place", async () => {
      const screen = await render(<Meter value={40} label="Storage" aria-labelledby="elsewhere" />);

      expect(screen.container.querySelector('[role="meter"]')).toHaveAttribute(
        'aria-labelledby',
        'elsewhere'
      );
    });
  });
});
