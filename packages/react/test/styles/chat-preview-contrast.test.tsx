/**
 * The link preview's text against the bubble it sits in.
 *
 * The site, the title and the description are body text, so WCAG 1.4.3 asks
 * 4.5:1 of them, on every bubble: a `solid` one is a full family fill, where
 * the ink is already as far from the fill as the family allows and nothing is
 * left to spend on fading the text or washing the card in its colour. The colours are resolved and composited by a canvas,
 * which is the same sRGB blend the browser paints with.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { ChatBubble } from 'neba';
import type { NebaColor, NebaVariant } from 'neba';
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

/** Paints each colour over the last, at its own alpha, and reads back the pixel. */
function paint(...layers: [color: string, alpha?: number][]): [number, number, number] {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d')!;

  for (const [color, alpha = 1] of layers) {
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }

  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** The opacity an element is drawn at, its ancestors' included. */
function drawnOpacity(element: Element): number {
  let opacity = 1;
  for (let node: Element | null = element; node; node = node.parentElement) {
    opacity *= Number(getComputedStyle(node).opacity);
  }
  return opacity;
}

const colors: NebaColor[] = ['primary', 'secondary', 'success', 'warning', 'danger', 'info'];
const variants: NebaVariant[] = ['solid', 'outline', 'text'];

describe('a link preview in a chat bubble', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const variant of variants) {
      it(`clears 4.5:1 for every line of text on every ${variant} bubble, ${theme}`, async () => {
        const screen = await render(
          <div data-theme={theme} style={{ background: 'var(--neba-surface)' }}>
            {colors.map((color) => (
              <ChatBubble
                key={color}
                variant={variant}
                color={color}
                data-testid={color}
                preview={{
                  url: 'https://example.com',
                  site: 'example.com',
                  title: 'Post',
                  description: 'What the page says about itself'
                }}
              >
                Read this
              </ChatBubble>
            ))}
          </div>
        );

        for (const color of colors) {
          const root = screen.getByTestId(color).element();
          const link = root.querySelector('a')!;
          // Every surface from the page up to the preview's own wash, in order.
          const surfaces: Element[] = [];
          for (let node: Element | null = link; node; node = node.parentElement) {
            surfaces.unshift(node);
          }
          const backdrop: [string][] = surfaces.map((node) => [
            getComputedStyle(node).backgroundColor
          ]);
          const behind = paint(['white'], ...backdrop);

          for (const text of [
            link.querySelector('.truncate')!,
            link.querySelector('.font-semibold')!,
            link.querySelector('.line-clamp-2')!
          ]) {
            const ink = paint(['white'], ...backdrop, [
              getComputedStyle(text).color,
              drawnOpacity(text)
            ]);

            expect
              .soft(contrast(ink, behind), `${color}: ${text.textContent}`)
              .toBeGreaterThanOrEqual(4.5);
          }
        }
      });
    }
  }
});
