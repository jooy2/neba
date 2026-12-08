import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { FloatingAction, FloatingActionButton } from 'neba';

describe('FloatingActionButton', () => {
  describe('rendering', () => {
    it('renders a button named by its label', async () => {
      const screen = await render(<FloatingActionButton label="Compose" />);

      await expect.element(screen.getByRole('button', { name: 'Compose' })).toBeInTheDocument();
    });

    it('draws a plus when it is given no glyph', async () => {
      const screen = await render(<FloatingActionButton label="Compose" data-testid="fab" />);

      expect(screen.getByTestId('fab').element().querySelectorAll('svg')).toHaveLength(1);
    });

    it('writes the label on the button when it is extended', async () => {
      const screen = await render(<FloatingActionButton label="Compose" extended />);

      await expect.element(screen.getByText('Compose')).toBeInTheDocument();
    });

    it('reflects a changed label on re-render', async () => {
      const screen = await render(<FloatingActionButton label="Before" />);

      await screen.rerender(<FloatingActionButton label="After" />);

      await expect.element(screen.getByRole('button', { name: 'After' })).toBeInTheDocument();
    });

    // `className` landed on the box in the corner rather than on the button, and
    // `style` on the button replaced the round radius.
    it('puts className and style on the button, keeping its round radius', async () => {
      const screen = await render(
        <FloatingActionButton
          label="Compose"
          className="my-own-class"
          style={{ marginTop: 4 }}
          data-testid="fab"
        />
      );
      const button = screen.getByRole('button', { name: 'Compose' }).element() as HTMLElement;

      expect(button).toHaveClass('my-own-class');
      expect(button.style.marginTop).toBe('4px');
      expect(button.style.borderRadius).toBe('9999px');
      expect(screen.getByTestId('fab').element()).not.toHaveClass('my-own-class');
    });

    it('takes classes for the box in the corner through classNames.frame', async () => {
      const screen = await render(
        <FloatingActionButton
          label="Compose"
          classNames={{ frame: 'my-frame' }}
          data-testid="fab"
        />
      );

      expect(screen.getByTestId('fab').element()).toHaveClass('my-frame');
    });

    it('forwards unknown props to the root', async () => {
      const screen = await render(
        <FloatingActionButton label="Compose" data-testid="fab" id="compose" />
      );

      expect(screen.getByTestId('fab').element()).toHaveAttribute('id', 'compose');
    });

    it('writes the offset into the slot the corner is placed off', async () => {
      const screen = await render(
        <FloatingActionButton label="Compose" offset={24} data-testid="fab" />
      );

      expect(screen.getByTestId('fab').element().style.getPropertyValue('--n-fab-offset')).toBe(
        '24px'
      );
    });

    // A button pinned to the bottom of a phone sits over the home indicator
    // unless the inset is added to its offset.
    it('adds the screen inset to the offset when pinned to the window, and only then', async () => {
      const screen = await render(<FloatingActionButton label="Compose" data-testid="fab" />);
      const root = screen.getByTestId('fab').element();

      expect(root.className).toContain('env(safe-area-inset-bottom)');

      await screen.rerender(
        <FloatingActionButton label="Compose" position="absolute" data-testid="fab" />
      );

      expect(root.className).not.toContain('safe-area-inset');
    });
  });

  describe('on its own', () => {
    it('fires its handler when it is pressed', async () => {
      const onClick = vi.fn();
      const screen = await render(<FloatingActionButton label="Compose" onClick={onClick} />);

      await screen.getByRole('button', { name: 'Compose' }).click();

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('says nothing about a dial it does not have', async () => {
      const screen = await render(<FloatingActionButton label="Compose" />);

      expect(
        screen.getByRole('button', { name: 'Compose' }).element().getAttribute('aria-expanded')
      ).toBeNull();
    });

    it('stops answering when it is disabled', async () => {
      const screen = await render(<FloatingActionButton label="Compose" disabled />);

      await expect.element(screen.getByRole('button', { name: 'Compose' })).toBeDisabled();
    });
  });

  describe('the dial', () => {
    const dial = (props: Record<string, unknown> = {}) => (
      <FloatingActionButton label="Share" openOnHover={false} {...props}>
        <FloatingAction label="Copy link" />
        <FloatingAction label="Email" />
      </FloatingActionButton>
    );

    // With the default `openOnHover` the pointer opened the dial on its way to
    // the button, and the click that followed shut it again. Every other test
    // turns hover off, which is why nothing caught it.
    it('keeps a dial the pointer opened up when the button is then clicked', async () => {
      const screen = await render(
        <FloatingActionButton label="Share">
          <FloatingAction label="Copy link" />
          <FloatingAction label="Email" />
        </FloatingActionButton>
      );
      const button = screen.getByRole('button', { name: 'Share' });

      await button.hover();
      await expect.element(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();

      await button.click();
      await expect.element(button).toHaveAttribute('aria-expanded', 'true');

      await button.click();
      await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    });

    // A pointer leaving a dial it did not leave open, or arriving at one that
    // is already up, changes nothing, so a caller hears nothing either.
    it('reports only the changes the pointer makes', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <>
          <FloatingActionButton label="Share" onOpenChange={onOpenChange}>
            <FloatingAction label="Copy link" />
          </FloatingActionButton>
          <button type="button">Elsewhere</button>
        </>
      );
      const button = screen.getByRole('button', { name: 'Share' });

      await button.hover();
      await expect.element(button).toHaveAttribute('aria-expanded', 'true');

      await button.click();
      await button.click();
      await expect.element(button).toHaveAttribute('aria-expanded', 'false');

      await screen.getByRole('button', { name: 'Elsewhere' }).hover();
      await button.hover();
      await expect.element(button).toHaveAttribute('aria-expanded', 'true');

      await button.click();
      await screen.getByRole('button', { name: 'Elsewhere' }).hover();
      await expect.element(button).toHaveAttribute('aria-expanded', 'false');

      expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
    });

    it('starts closed and says so', async () => {
      const screen = await render(dial());

      await expect
        .element(screen.getByRole('button', { name: 'Share' }))
        .toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('button', { name: 'Copy link' }).query()).toBeNull();
    });

    it('opens when the button is pressed', async () => {
      const screen = await render(dial());

      await screen.getByRole('button', { name: 'Share' }).click();

      await expect.element(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
      await expect
        .element(screen.getByRole('button', { name: 'Share' }))
        .toHaveAttribute('aria-expanded', 'true');
    });

    it('reports the new state', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(dial({ onOpenChange }));

      await screen.getByRole('button', { name: 'Share' }).click();

      expect(onOpenChange).toHaveBeenCalledWith(true);
    });

    it('leaves a controlled dial where it was put', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(dial({ open: false, onOpenChange }));

      await screen.getByRole('button', { name: 'Share' }).click();

      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(screen.getByRole('button', { name: 'Copy link' }).query()).toBeNull();
    });

    it('points at the dial it opened', async () => {
      const screen = await render(dial({ defaultOpen: true }));

      const controls = screen
        .getByRole('button', { name: 'Share' })
        .element()
        .getAttribute('aria-controls');

      expect(controls).not.toBeNull();
      expect(document.getElementById(controls as string)).not.toBeNull();
    });

    /**
     * The dial arrived in one frame, which on a corner of the screen reads as
     * something having gone wrong rather than as something having opened.
     * Opacity and nothing else — these are buttons with words beside them.
     */
    it('fades in rather than switching on', async () => {
      const screen = await render(dial({ defaultOpen: true }));

      const controls = screen
        .getByRole('button', { name: 'Share' })
        .element()
        .getAttribute('aria-controls') as string;
      const panel = document.getElementById(controls) as HTMLElement;

      expect(panel.className).toContain('animation:neba-anim-fade');
      expect(panel.className).not.toContain('translate');
    });

    it('fires an action and puts the dial away', async () => {
      const onClick = vi.fn();
      const screen = await render(
        <FloatingActionButton label="Share" openOnHover={false} defaultOpen>
          <FloatingAction label="Copy link" onClick={onClick} />
        </FloatingActionButton>
      );

      await screen.getByRole('button', { name: 'Copy link' }).click();

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: 'Copy link' }).query()).toBeNull();
    });

    it('puts the focus back on the button when an action closes the dial', async () => {
      const screen = await render(
        <FloatingActionButton label="Share" openOnHover={false} defaultOpen>
          <FloatingAction label="Copy link" />
        </FloatingActionButton>
      );

      screen.getByRole('button', { name: 'Copy link' }).element().focus();
      await userEvent.keyboard('{Enter}');

      await expect.element(screen.getByRole('button', { name: 'Share' })).toHaveFocus();
    });

    // The radius is an inline declaration, and the action's other props were
    // spread after it, so a style of the caller's left the action square.
    it('keeps an action round when the action is given a style of its own', async () => {
      const screen = await render(
        <FloatingActionButton label="Share" openOnHover={false} defaultOpen>
          <FloatingAction label="Copy link" style={{ marginInlineEnd: '4px' }} />
        </FloatingActionButton>
      );
      const action = screen.getByRole('button', { name: 'Copy link' }).element() as HTMLElement;

      expect(action.style.borderRadius).toBe('9999px');
      expect(action.style.marginInlineEnd).toBe('4px');
    });

    it('keeps the dial up when it was told to', async () => {
      const screen = await render(
        <FloatingActionButton label="Share" openOnHover={false} closeOnAction={false} defaultOpen>
          <FloatingAction label="Copy link" />
        </FloatingActionButton>
      );

      await screen.getByRole('button', { name: 'Copy link' }).click();

      await expect.element(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    });

    it('draws each action’s name beside it, and stops when asked', async () => {
      const screen = await render(dial({ defaultOpen: true }));

      await expect.element(screen.getByText('Copy link')).toBeInTheDocument();

      await screen.rerender(
        <FloatingActionButton label="Share" openOnHover={false} defaultOpen showLabels={false}>
          <FloatingAction label="Copy link" />
        </FloatingActionButton>
      );

      expect(screen.getByText('Copy link').query()).toBeNull();
      // The name is still on the button, which is where it always mattered.
      await expect.element(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    });

    it('will not open a dial it has no actions for', async () => {
      const screen = await render(
        <FloatingActionButton label="Share" defaultOpen>
          {false}
        </FloatingActionButton>
      );

      expect(
        screen.getByRole('button', { name: 'Share' }).element().getAttribute('aria-expanded')
      ).toBeNull();
    });

    it('closes on Escape and hands the focus back', async () => {
      const screen = await render(dial());
      const trigger = screen.getByRole('button', { name: 'Share' });

      await trigger.click();
      await expect.element(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
      // Before pressing a key, wait for the thing being typed at to hold the
      // focus — a key pressed in between lands wherever the focus still was.
      await expect.element(trigger).toHaveFocus();

      await userEvent.keyboard('{Escape}');

      expect(screen.getByRole('button', { name: 'Copy link' }).query()).toBeNull();
      await expect.element(trigger).toHaveFocus();
    });
  });
});
