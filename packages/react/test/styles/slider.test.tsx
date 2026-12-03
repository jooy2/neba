/**
 * A Slider measured with the stylesheet on: its thumbs under the pointer and
 * in a drag, and the length of a vertical one.
 *
 * Base UI writes `data-dragging` on every thumb of a range at once, so both
 * thumbs rang while one was dragged. And the ring took the place of the top
 * light in the shadow list, so the light went out on hover and in a drag.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { Slider } from 'neba';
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

/** The top light and hairline as the browser writes them out. */
function plate(within: Element) {
  const probe = document.createElement('div');

  probe.style.boxShadow = 'var(--neba-plate-glass)';
  within.append(probe);

  const written = getComputedStyle(probe).boxShadow;

  probe.remove();

  return written;
}

const shadowOf = (element: Element) => getComputedStyle(element).boxShadow;

describe('the thumbs of a Slider', () => {
  it('ring only the thumb a drag holds, with the top light kept', async () => {
    const screen = await render(
      <Slider aria-label="Price" defaultValue={[20, 80]} style={{ width: 300 }} />
    );
    const root = screen.container.firstElementChild!;
    const [first, second] = Array.from(root.querySelectorAll<HTMLElement>('.neba-slider-thumb'));
    const control = root.querySelector<HTMLElement>('[data-base-ui-slider-control], .touch-none')!;
    const rest = shadowOf(second);
    const light = plate(first);

    expect(rest).toContain(light);

    control.setPointerCapture = () => {};

    const box = first.getBoundingClientRect();

    first.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2
      })
    );

    await expect.poll(() => shadowOf(first)).not.toBe(rest);

    expect(shadowOf(first)).toContain(light);
    expect(shadowOf(first).startsWith(rest)).toBe(true);
    expect(shadowOf(second)).toBe(rest);

    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  });

  it('keeps the top light under the ring the pointer brings', async () => {
    const screen = await render(
      <Slider aria-label="Volume" defaultValue={50} style={{ width: 300 }} />
    );
    const thumb = screen.container.querySelector<HTMLElement>('.neba-slider-thumb')!;
    const light = plate(thumb);
    const rest = shadowOf(thumb);

    await userEvent.hover(thumb);
    await expect.poll(() => shadowOf(thumb)).not.toBe(rest);

    expect(shadowOf(thumb)).toContain(light);
  });
});

// The box holding a vertical track was fixed at 10rem, so a height on the
// slider left the track as it was.
describe('a vertical Slider', () => {
  const trackOf = (root: Element) =>
    root.querySelector('.neba-slider-rail')!.getBoundingClientRect().height;

  it('is 10rem tall where it is given no height', async () => {
    const screen = await render(
      <Slider aria-label="Low" orientation="vertical" defaultValue={50} />
    );

    expect(trackOf(screen.container)).toBeCloseTo(160, 0);
  });

  it('fills a height it is given', async () => {
    const screen = await render(
      <Slider aria-label="Low" orientation="vertical" defaultValue={50} style={{ height: 320 }} />
    );

    expect(trackOf(screen.container)).toBeCloseTo(320, 0);
  });
});
