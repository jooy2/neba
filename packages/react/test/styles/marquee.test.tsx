/**
 * An `AnimateMarquee` under the stylesheet, which is where its motion is.
 *
 * Its duration is measured after the first render, and changes whenever the
 * strip does, and a running animation whose duration changes reads its place
 * off the new one. No component test loads the stylesheet, so none of them has
 * an animation to look at.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { cdp, server } from 'vitest/browser';
// Where the provider gives `cdp()` its `send`; the test config names only the
// provider's context, which leaves the session's type empty.
import type {} from '@vitest/browser-playwright';
import { AnimateMarquee } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';
import { contextMedia } from './media.js';

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(() => {
  sheet.remove();
});

/** How far through its current pass the first track's animation is, from 0 to 1. */
function progress(root: Element): number {
  const [animation] = root.querySelector('.neba-marquee-track')!.getAnimations();
  const timing = animation.effect!.getComputedTiming();

  return Number(timing.progress);
}

describe('AnimateMarquee under the stylesheet', () => {
  // The strip jumped once after hydration, when the measured duration replaced
  // the one a server guesses, and again on every resize.
  it('stays where it was when its duration changes', async () => {
    const strip = (duration: number) => (
      <AnimateMarquee duration={duration} pauseOnHover={false} data-testid="strip">
        <span>Alpha</span>
        <span>Beta</span>
      </AnimateMarquee>
    );
    const screen = await render(strip(8000));
    const root = screen.getByTestId('strip').element();

    await new Promise((resolve) => setTimeout(resolve, 1000));

    const before = progress(root);

    await screen.rerender(strip(2000));

    expect(before).toBeGreaterThan(0.05);
    expect(Math.abs(progress(root) - before)).toBeLessThan(0.03);
  });

  // Under RTL the row lays the second copy out to the left of the first, and
  // the strip still moved leftwards, carrying it away from where the first
  // began: the right of the box emptied as each pass went on.
  for (const dir of ['ltr', 'rtl'] as const) {
    it(`brings the second copy to where the first began, ${dir}`, async () => {
      const screen = await render(
        <div dir={dir} style={{ width: 400 }}>
          <AnimateMarquee duration={4000} gap={20} pauseOnHover={false} data-testid="strip">
            <span>Alpha</span>
            <span>Beta</span>
          </AnimateMarquee>
        </div>
      );
      const tracks = [
        ...screen
          .getByTestId('strip')
          .element()
          .querySelectorAll<HTMLElement>('.neba-marquee-track')
      ];
      const animations = tracks.map((track) => track.getAnimations()[0]);

      for (const animation of animations) {
        animation.pause();
        animation.currentTime = 0;
      }

      const start = tracks[0].getBoundingClientRect().left;

      for (const animation of animations) {
        animation.currentTime = 3999;
      }

      expect(Math.abs(tracks[1].getBoundingClientRect().left - start)).toBeLessThan(1);
    });
  }

  // Unclipped, a still column ran on past the foot of a box of a fixed height
  // and over whatever was laid out below it.
  it.runIf(server.browser === 'chromium')(
    'scrolls a still vertical strip inside a box of a fixed height',
    async () => {
      const session = cdp();

      await session.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
      });

      try {
        const screen = await render(
          <AnimateMarquee
            orientation="vertical"
            gap={8}
            style={{ height: 100 }}
            data-testid="strip"
          >
            {['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((word) => (
              <div key={word} style={{ height: 40 }}>
                {word}
              </div>
            ))}
          </AnimateMarquee>
        );
        const box = screen.getByTestId('strip').element() as HTMLElement;

        await expect.poll(() => box.querySelectorAll('.neba-marquee-track').length).toBe(1);

        expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
        expect(getComputedStyle(box).overflowY).toBe('auto');
      } finally {
        await session.send('Emulation.setEmulatedMedia', contextMedia);
      }
    }
  );
});
