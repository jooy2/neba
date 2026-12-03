import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { Switch } from 'neba';

describe('Switch', () => {
  describe('rendering', () => {
    it('renders a switch named by its label', async () => {
      const screen = await render(<Switch label="Email alerts" />);

      await expect
        .element(screen.getByRole('switch', { name: 'Email alerts' }))
        .toBeInTheDocument();
    });

    it('renders without a label', async () => {
      const screen = await render(<Switch aria-label="Dark mode" />);

      await expect.element(screen.getByRole('switch', { name: 'Dark mode' })).toBeInTheDocument();
    });

    it('renders the description', async () => {
      const screen = await render(<Switch label="Alerts" description="Sent immediately." />);

      await expect.element(screen.getByText('Sent immediately.')).toBeInTheDocument();
    });

    it('reflects a changed label on re-render', async () => {
      const screen = await render(<Switch label="Before" />);

      await screen.rerender(<Switch label="After" />);

      await expect.element(screen.getByText('After')).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });

    it('puts the label after the track by default and before it on request', async () => {
      const screen = await render(<Switch label="Alerts" />);

      expect(
        screen
          .getByRole('switch')
          .element()
          .compareDocumentPosition(screen.getByText('Alerts').element()) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();

      await screen.rerender(<Switch label="Alerts" labelSide="start" />);

      expect(
        screen
          .getByRole('switch')
          .element()
          .compareDocumentPosition(screen.getByText('Alerts').element()) &
          Node.DOCUMENT_POSITION_PRECEDING
      ).toBeTruthy();
    });

    // `labelPlacement` means where a field's label is drawn everywhere else,
    // so the side is `labelSide`; the old name is read for one more minor.
    it('still takes the side under its old name, and prefers the new one', async () => {
      const before = (node: Element, label: Element) =>
        Boolean(node.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_PRECEDING);
      const screen = await render(<Switch label="Alerts" labelPlacement="start" />);

      expect(
        before(screen.getByRole('switch').element(), screen.getByText('Alerts').element())
      ).toBe(true);

      await screen.rerender(<Switch label="Alerts" labelPlacement="start" labelSide="end" />);

      expect(
        before(screen.getByRole('switch').element(), screen.getByText('Alerts').element())
      ).toBe(false);
    });
  });

  // Nothing loads Tailwind into the test run, so the track renders at zero size.
  // The label is both the reachable target and the real user path.
  describe('behaviour', () => {
    it('turns on when its label is clicked', async () => {
      const screen = await render(<Switch label="Email alerts" />);
      const control = screen.getByRole('switch');

      await expect.element(control).not.toBeChecked();

      await screen.getByText('Email alerts').click();

      await expect.element(control).toBeChecked();
    });

    it('reports the new state', async () => {
      const onCheckedChange = vi.fn();
      const screen = await render(<Switch label="Alerts" onCheckedChange={onCheckedChange} />);

      await screen.getByText('Alerts').click();

      expect(onCheckedChange).toHaveBeenCalledTimes(1);
      expect(onCheckedChange.mock.calls[0][0]).toBe(true);
    });

    it('honours a controlled checked prop', async () => {
      const screen = await render(<Switch label="Alerts" checked onCheckedChange={() => {}} />);

      await expect.element(screen.getByRole('switch')).toBeChecked();

      await screen.rerender(<Switch label="Alerts" checked={false} onCheckedChange={() => {}} />);

      await expect.element(screen.getByRole('switch')).not.toBeChecked();
    });

    it('does not move when read-only', async () => {
      const onCheckedChange = vi.fn();
      const screen = await render(
        <Switch label="Alerts" readOnly onCheckedChange={onCheckedChange} />
      );

      await screen.getByText('Alerts').click();

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('is out of reach when disabled', async () => {
      const screen = await render(<Switch label="Alerts" disabled />);

      await expect.element(screen.getByRole('switch')).toBeDisabled();
    });
  });

  describe('style props', () => {
    it('maps colour onto the token slots', async () => {
      const screen = await render(<Switch label="Alerts" color="success" />);
      const root = screen.getByText('Alerts').element().closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-fill')).toBe('var(--neba-success-fill)');
      expect(root.style.getPropertyValue('--n-ring')).toBe('var(--neba-success-ring)');
    });

    it('re-points the colour family at danger when invalid', async () => {
      const screen = await render(<Switch label="Alerts" color="info" error="Pick one" />);
      const root = screen.getByText('Alerts').element().closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-fill')).toBe('var(--neba-danger-fill)');
      await expect.element(screen.getByText('Pick one')).toBeInTheDocument();
    });

    it('scales the track with size', async () => {
      const screen = await render(<Switch label="Alerts" size="xl" />);
      const track = screen.getByRole('switch').element();

      expect(track).toHaveClass('h-7');
      expect(track).toHaveClass('w-13');
    });

    /**
     * The track is taller than the line of text beside it from `md` up, and the
     * row makes room for it rather than letting it be drawn outside the field,
     * where a scrolling ancestor clips its top.
     */
    it('makes room in the row for a track taller than its line of text', async () => {
      const screen = await render(<Switch label="Alerts" size="xl" />);

      expect(screen.getByRole('switch').element().closest('div')).toHaveClass(
        'py-[calc((1.75rem-1lh)/2)]'
      );

      // At `sm` the track fits inside the line, and room made for it there would
      // push it off the centre of the label rather than onto it
      await screen.rerender(<Switch label="Alerts" size="sm" />);

      expect(screen.getByRole('switch').element().closest('div')?.className).not.toContain('py-[');
    });

    /** The same flattening a Checkbox's tick and a Radio's dot take. */
    it('wears no plate on the track, on or off', async () => {
      const screen = await render(<Switch label="Alerts" defaultChecked />);
      const track = screen.getByRole('switch').element();

      expect(track.className).not.toContain('neba-plate');
      expect(track.className).toContain('backdrop-filter');
    });

    // `inset-inline-start`, so on and off swap ends under RTL.
    it('moves the thumb with a logical offset rather than a transform', async () => {
      const screen = await render(<Switch label="Alerts" checked onCheckedChange={() => {}} />);
      const thumb = screen.getByRole('switch').element().firstElementChild as HTMLElement;

      expect(thumb).toHaveClass('start-0.5', 'data-[checked]:start-[calc(100%-1.25rem+4px)]');
      expect(thumb.outerHTML).not.toContain('translate');
      expect(thumb.outerHTML).not.toContain('scale');
    });
  });
  describe('slots', () => {
    it('puts a class name on every part it was given one for', async () => {
      const screen = await render(
        <Switch
          label="Alerts"
          description="Only the urgent ones."
          error="Required"
          classNames={{
            label: 'slot-label',
            control: 'slot-control',
            thumb: 'slot-thumb',
            description: 'slot-description',
            error: 'slot-error'
          }}
        />
      );
      const track = screen.getByRole('switch').element();

      expect(track).toHaveClass('slot-control');
      expect(track.querySelector('.slot-thumb')).not.toBeNull();
      expect(screen.getByText('Alerts').element()).toHaveClass('slot-label');
      expect(screen.getByText('Only the urgent ones.').element()).toHaveClass('slot-description');
      expect(screen.getByText('Required').element()).toHaveClass('slot-error');
    });

    it('leaves the field wrapper to `className`', async () => {
      const screen = await render(
        <Switch label="Alerts" className="root-class" classNames={{ control: 'control-class' }} />
      );
      const track = screen.getByRole('switch').element();

      expect(track).not.toHaveClass('root-class');
      expect(track.closest('.root-class')).not.toBeNull();
    });
  });
});
