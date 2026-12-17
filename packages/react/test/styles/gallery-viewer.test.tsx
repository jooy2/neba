/**
 * The box a Gallery's viewer holds for a picture.
 *
 * The previous and next buttons are centred on the frame the picture sits in,
 * so a frame sized by the picture moved them every time a picture arrived. The
 * frame is held from the item's ratio where there is one, and at the viewer's
 * full height where there is not, so a picture far smaller than either leaves
 * the buttons where they were.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { Gallery } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

// One pixel: whatever the box is, it is not the picture's size.
const DOT = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(() => {
  sheet.remove();
});

describe('the Gallery viewer', () => {
  it('holds a box of the shape a picture is shown in', async () => {
    const screen = await render(
      <Gallery
        items={[
          { src: DOT, alt: 'A ridge', ratio: '3 / 2' },
          { src: `${DOT}#2`, alt: 'A cliff', ratio: '2 / 3' }
        ]}
        preview
      />
    );

    await screen.getByRole('button', { name: /A ridge/ }).click();
    await expect.element(screen.getByRole('dialog')).toBeInTheDocument();

    const dialog = screen.getByRole('dialog').element();

    await vi.waitFor(() => expect(dialog.querySelector('img')).not.toBeNull());

    const frame = screen.getByRole('button', { name: 'Next image' }).element().parentElement!
      .parentElement!;

    await vi.waitFor(() => {
      const box = frame.getBoundingClientRect();

      expect(box.width / box.height).toBeCloseTo(3 / 2, 1);
    });
  });

  it('holds the frame at its full height for a picture with no ratio', async () => {
    const screen = await render(
      <Gallery
        items={[
          { src: DOT, alt: 'A dot' },
          { src: `${DOT}#2`, alt: 'Another dot' }
        ]}
        preview
      />
    );

    await screen.getByRole('button', { name: /A dot/ }).click();
    await expect.element(screen.getByRole('dialog')).toBeInTheDocument();

    const frame = screen.getByRole('button', { name: 'Next image' }).element().parentElement!
      .parentElement!;

    await vi.waitFor(() =>
      expect(frame.getBoundingClientRect().height).toBeCloseTo(window.innerHeight * 0.7, 0)
    );
  });
});
