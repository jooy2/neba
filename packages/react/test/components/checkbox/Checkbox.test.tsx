import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { Checkbox } from 'neba';

describe('Checkbox', () => {
  describe('rendering', () => {
    it('renders a checkbox named by its label', async () => {
      const screen = await render(<Checkbox label="Remember me" />);

      await expect
        .element(screen.getByRole('checkbox', { name: 'Remember me' }))
        .toBeInTheDocument();
    });

    it('renders without a label', async () => {
      const screen = await render(<Checkbox aria-label="Select row" />);

      await expect
        .element(screen.getByRole('checkbox', { name: 'Select row' }))
        .toBeInTheDocument();
    });

    it('renders the description', async () => {
      const screen = await render(<Checkbox label="Emails" description="About once a week." />);

      await expect.element(screen.getByText('About once a week.')).toBeInTheDocument();
    });

    it('reflects a changed label on re-render', async () => {
      const screen = await render(<Checkbox label="Before" />);

      await screen.rerender(<Checkbox label="After" />);

      await expect.element(screen.getByText('After')).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });

    it('keeps caller-supplied class names on the field wrapper', async () => {
      const screen = await render(<Checkbox label="Tick" className="my-own-class" />);

      expect(screen.getByText('Tick').element().closest('.my-own-class')).not.toBeNull();
    });
  });

  // Nothing loads Tailwind into the test run, so the tick renders at zero size
  // and cannot be clicked directly. Every interaction below goes through the
  // label, which is the path a real user takes anyway — and the fact that it
  // works is what proves Base UI's Field wired the two together.
  describe('behaviour', () => {
    it('toggles when its label is clicked', async () => {
      const screen = await render(<Checkbox label="Remember me" />);
      const checkbox = screen.getByRole('checkbox', { name: 'Remember me' });

      await expect.element(checkbox).not.toBeChecked();

      await screen.getByText('Remember me').click();

      await expect.element(checkbox).toBeChecked();
    });

    it('reports the new state', async () => {
      const onCheckedChange = vi.fn();
      const screen = await render(
        <Checkbox label="Remember me" onCheckedChange={onCheckedChange} />
      );

      await screen.getByText('Remember me').click();

      expect(onCheckedChange).toHaveBeenCalledTimes(1);
      expect(onCheckedChange.mock.calls[0][0]).toBe(true);
    });

    it('honours a controlled checked prop', async () => {
      const screen = await render(
        <Checkbox label="Remember me" checked onCheckedChange={() => {}} />
      );

      await expect.element(screen.getByRole('checkbox')).toBeChecked();

      await screen.rerender(
        <Checkbox label="Remember me" checked={false} onCheckedChange={() => {}} />
      );

      await expect.element(screen.getByRole('checkbox')).not.toBeChecked();
    });

    it('is out of reach when disabled', async () => {
      const screen = await render(<Checkbox label="Remember me" disabled />);
      const checkbox = screen.getByRole('checkbox').element();

      await expect.element(screen.getByRole('checkbox')).toBeDisabled();
      expect(checkbox).toHaveAttribute('tabindex', '-1');
      expect(checkbox).toHaveClass('text-(--neba-disabled-fg)');
    });

    // A ticked box deepened under the pointer and a mixed one held its fill, so
    // the parent of a CheckboxGroup said nothing when the pointer reached it.
    it('deepens a mixed box under the pointer as it does a ticked one', async () => {
      const screen = await render(<Checkbox label="All" indeterminate />);

      expect(screen.getByRole('checkbox').element()).toHaveClass(
        'data-[checked]:hover:bg-(--n-fill-hover)',
        'data-[indeterminate]:hover:bg-(--n-fill-hover)'
      );
    });

    it('does not toggle when read-only', async () => {
      const onCheckedChange = vi.fn();
      const screen = await render(
        <Checkbox label="Remember me" readOnly onCheckedChange={onCheckedChange} />
      );

      await screen.getByText('Remember me').click();

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    // A read-only tick is the same tick, desaturated. It filled for checked
    // and not for mixed, so a read-only "some of these" drew a white dash on
    // an empty box.
    it('fills a read-only mixed state the way it fills an editable one', async () => {
      const screen = await render(
        <>
          <Checkbox label="Editable" indeterminate />
          <Checkbox label="Read-only" indeterminate readOnly />
        </>
      );

      const fills = (name: string) =>
        [...screen.getByRole('checkbox', { name }).element().classList].filter(
          (one) => one.startsWith('data-[indeterminate]:') && !one.includes('hover:')
        );

      expect(fills('Editable').length).toBeGreaterThan(0);
      expect(fills('Read-only')).toEqual(fills('Editable'));
    });

    it('reports a mixed state', async () => {
      const screen = await render(<Checkbox label="All" indeterminate />);

      await expect.element(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
    });
  });

  describe('validation', () => {
    it('renders the error message', async () => {
      const screen = await render(<Checkbox label="Terms" error="You have to agree." />);

      await expect.element(screen.getByText('You have to agree.')).toBeInTheDocument();
    });

    it('re-points the colour family at danger when invalid', async () => {
      const screen = await render(<Checkbox label="Terms" color="success" error="Required" />);
      const root = screen.getByText('Terms').element().closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-fill')).toBe('var(--neba-danger-fill)');
    });

    it('can be made invalid without a message', async () => {
      const screen = await render(<Checkbox label="Terms" invalid />);

      await expect.element(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Required').query()).toBeNull();
    });
  });

  describe('style props', () => {
    it('maps colour onto the token slots', async () => {
      const screen = await render(<Checkbox label="Tick" color="success" />);
      const root = screen.getByText('Tick').element().closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-fill')).toBe('var(--neba-success-fill)');
      expect(root.style.getPropertyValue('--n-ring')).toBe('var(--neba-success-ring)');
    });

    it('keeps the sheet undyed', async () => {
      const screen = await render(<Checkbox label="Tick" color="success" />);
      const root = screen.getByText('Tick').element().closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-panel')).toBe('var(--neba-panel)');
    });

    it('scales the tick with size', async () => {
      const screen = await render(<Checkbox label="Tick" size="xl" />);

      expect(screen.getByRole('checkbox').element()).toHaveClass('size-6');
    });

    /**
     * The white plate is light catching a cut edge at 32px and a bevel at 18px.
     * A tick keeps the acrylic surface and drops the highlight.
     */
    it('wears no plate, checked or not', async () => {
      const screen = await render(<Checkbox label="Tick" defaultChecked />);
      const tick = screen.getByRole('checkbox').element();

      expect(tick.className).not.toContain('neba-plate');
      // The surface itself stays — it is the highlight that goes, not the sheet.
      expect(tick.className).toContain('backdrop-filter');
    });

    it('measures the tick against the label’s own line, not the page’s', async () => {
      const screen = await render(<Checkbox label="Tick" />);
      const row = screen.getByRole('checkbox').element().parentElement
        ?.parentElement as HTMLElement;

      // `1lh` on the tick's wrapper only lines up with the label if the row
      // pins the leading both of them read.
      expect(row).toHaveClass('leading-[1.4]');
    });

    /**
     * The box answered a click in colour and the mark inside it answered not at
     * all — it was there on one frame and gone on the next. It is drawn now,
     * along its own length, which needs the path normalised so one dash number
     * covers both the tick and the indeterminate dash.
     */
    it('draws the mark rather than switching it on', async () => {
      const screen = await render(<Checkbox label="Tick" defaultChecked />);
      const indicator = screen.getByRole('checkbox').element().querySelector('svg')
        ?.parentElement as HTMLElement;

      expect(indicator.className).toContain('stroke-dashoffset');
      expect(indicator.className).toContain('data-[starting-style]:opacity-0');
      expect(indicator.querySelector('path')?.getAttribute('pathLength')).toBe('1');
    });

    it('draws the indeterminate dash the same way', async () => {
      const screen = await render(<Checkbox label="Tick" indeterminate />);
      const path = screen.getByRole('checkbox').element().querySelector('path');

      expect(path?.getAttribute('pathLength')).toBe('1');
    });

    it('never applies a transform', async () => {
      const screen = await render(
        <Checkbox label="Tick" description="Note" error="Bad" indeterminate />
      );
      const root = screen.getByText('Tick').element().closest('[style]') as HTMLElement;

      expect(root.outerHTML).not.toContain('scale');
      expect(root.outerHTML).not.toContain('translate');
    });
  });
  describe('slots', () => {
    it('puts a class name on every part it was given one for', async () => {
      const screen = await render(
        <Checkbox
          label="Terms"
          description="The long version."
          error="Required"
          defaultChecked
          classNames={{
            label: 'slot-label',
            control: 'slot-control',
            indicator: 'slot-indicator',
            description: 'slot-description',
            error: 'slot-error'
          }}
        />
      );
      const tick = screen.getByRole('checkbox').element();

      expect(tick).toHaveClass('slot-control');
      expect(tick.querySelector('.slot-indicator')).not.toBeNull();
      expect(screen.getByText('Terms').element()).toHaveClass('slot-label');
      expect(screen.getByText('The long version.').element()).toHaveClass('slot-description');
      expect(screen.getByText('Required').element()).toHaveClass('slot-error');
    });

    it('leaves the field wrapper to `className`', async () => {
      const screen = await render(
        <Checkbox label="Terms" className="root-class" classNames={{ control: 'control-class' }} />
      );
      const tick = screen.getByRole('checkbox').element();

      expect(tick).not.toHaveClass('root-class');
      expect(tick.closest('.root-class')).not.toBeNull();
    });
  });
});
