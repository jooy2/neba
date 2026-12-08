/**
 * Where a toast flicked away fades, measured with the stylesheet on.
 *
 * Base UI moves a toast with an inline `transform` only while the finger is
 * down. Once a swipe dismissed it, nothing held it where it was let go, so it
 * was back in its place for the length of the fade.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Button, ToastProvider, useToast } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
  // A fade long enough to measure the toast in the middle of it.
  document.documentElement.style.setProperty('--neba-duration', '5s');
});

afterAll(() => {
  sheet.remove();
  document.documentElement.style.removeProperty('--neba-duration');
});

function Raise() {
  const toast = useToast();

  return <Button onClick={() => toast.add({ title: 'Saved', timeout: 0 })}>Raise</Button>;
}

describe('a toast flicked away', () => {
  it('fades where the finger let go of it', async () => {
    const screen = await render(
      <ToastProvider>
        <Raise />
      </ToastProvider>
    );

    await screen.getByRole('button', { name: 'Raise' }).click();
    await expect.element(screen.getByText('Saved')).toBeInTheDocument();

    const toast = screen.getByText('Saved').element().closest('[role="dialog"]') as HTMLElement;

    await expect.poll(() => toast.hasAttribute('data-starting-style')).toBe(false);

    const start = toast.getBoundingClientRect();
    const y = start.top + start.height / 2;
    let x = start.left + 20;

    toast.setPointerCapture = () => {};
    toast.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: x,
        clientY: y
      })
    );

    for (let step = 0; step < 6; step += 1) {
      x += 20;
      toast.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          buttons: 1,
          pointerId: 1,
          clientX: x,
          clientY: y,
          movementX: 20
        })
      );
    }

    // Where the finger has it, which Base UI counts from the first move.
    await expect.poll(() => toast.style.transform).toContain('translateX(100px)');
    const held = toast.getBoundingClientRect().left;

    toast.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: x, clientY: y })
    );

    await expect.poll(() => toast.hasAttribute('data-ending-style')).toBe(true);
    expect(toast.getAttribute('data-swipe-direction')).toBe('right');
    expect(held - start.left).toBeCloseTo(100, 0);
    expect(toast.getBoundingClientRect().left).toBeCloseTo(held, 0);
  });
});
