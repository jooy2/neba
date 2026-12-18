/**
 * An Image's frame and a Gallery's tiles with the stylesheet on: the line, a
 * cut frame's shadow and line, a tile that dims over a filter, and the foot of
 * a justified wall.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Gallery, Image } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

const OK = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(() => {
  sheet.remove();
});

describe("an Image's frame", () => {
  // The trigger sets no padding, and the standalone reset left a button the
  // browser's own, so the picture sat 6px inside the box that opens it.
  it('fills the button that opens its preview', async () => {
    const screen = await render(
      <div style={{ width: 200 }}>
        <Image src={OK} alt="A ridge" ratio={1} preview />
      </div>
    );
    const press = screen.getByRole('button', { name: 'A ridge' }).element();
    const picture = press.querySelector('img')!.getBoundingClientRect();
    const box = press.getBoundingClientRect();

    expect(picture.left).toBeCloseTo(box.left, 0);
    expect(picture.right).toBeCloseTo(box.right, 0);
    expect(picture.top).toBeCloseTo(box.top, 0);
  });

  // The line's colour defaulted to `--neba-line`, which nothing defines, and
  // an unknown colour made the whole shadow invalid.
  it('draws the line it is asked for in the house hairline', async () => {
    const screen = await render(
      <Image src={OK} alt="A ridge" frame={{ border: true }} classNames={{ frame: 'mount' }} />
    );
    const line = screen.container.querySelector('.mount')!.lastElementChild!;

    expect(getComputedStyle(line).boxShadow).not.toBe('none');
  });

  // Its own clip path cut the frame's shadow away.
  it('shadows a cut frame from the element around it', async () => {
    const screen = await render(
      <Image
        src={OK}
        alt="A ridge"
        frame={{ shape: 'cut', elevation: 2 }}
        classNames={{ frame: 'mount' }}
      />
    );
    const mount = screen.container.querySelector<HTMLElement>('.mount')!;

    expect(getComputedStyle(mount).boxShadow).toBe('none');
    expect(getComputedStyle(mount.parentElement!).filter).toContain('drop-shadow');
  });

  // An inset shadow runs along the box's sides, so the diagonals had no line.
  it("draws a cut frame's line as a ring on its outline", async () => {
    const screen = await render(
      <Image
        src={OK}
        alt="A ridge"
        frame={{ shape: 'cut', border: 2, borderColor: 'red' }}
        classNames={{ frame: 'mount' }}
      />
    );
    const line = screen.container.querySelector('.mount')!.lastElementChild!;
    const style = getComputedStyle(line);

    expect(style.clipPath).toContain('evenodd');
    expect(style.backgroundColor).toBe('rgb(255, 0, 0)');
  });
});

describe("a Gallery's tiles", () => {
  // The tile's class set `filter` and lost to the picture's inline filter.
  it('dims a tile under the pointer over a filter', async () => {
    const screen = await render(
      <Gallery
        items={[{ src: OK, alt: 'A ridge', ratio: 1 }]}
        hover="dim"
        filter="grayscale"
        label="Field notes"
      />
    );
    const picture = screen.container.querySelector('img')!;

    await screen.getByRole('img', { name: 'A ridge' }).hover();

    await expect.poll(() => getComputedStyle(picture).filter).toContain('brightness');
    expect(getComputedStyle(picture).filter).toContain('grayscale');
  });

  // A pressable tile and a tile with its caption below sat at the top of the
  // cells they spanned, the frame as tall as the file rather than the cell.
  it('fills the cells a quilted tile spans, pressable or captioned', async () => {
    const screen = await render(
      <div style={{ width: 320 }}>
        <Gallery
          layout="quilted"
          columns={2}
          rowHeight={100}
          gap={8}
          caption="below"
          onItemSelect={() => {}}
          items={[
            { src: OK, alt: 'A ridge', rows: 2, title: 'Ridge' },
            { src: OK, alt: 'A cliff' },
            { src: OK, alt: 'A cove' }
          ]}
          label="Field notes"
        />
      </div>
    );
    const tile = screen.container.querySelector('li')!;
    const press = tile.querySelector('button')!;
    const frame = press.firstElementChild!;
    const legend = frame.nextElementSibling!;

    const cell = press.getBoundingClientRect();
    const picture = frame.getBoundingClientRect();

    // Two rows of 100 and the gap between them.
    expect(tile.getBoundingClientRect().height).toBeCloseTo(208, 0);
    expect(cell.height).toBeCloseTo(208, 0);
    // The frame meets the cell's edges, with none of a button's own padding
    // around it, and the caption sits at the foot of the cell.
    expect(picture.top).toBeCloseTo(cell.top, 0);
    expect(picture.left).toBeCloseTo(cell.left, 0);
    expect(picture.right).toBeCloseTo(cell.right, 0);
    expect(legend.getBoundingClientRect().bottom).toBeCloseTo(cell.bottom, 0);
    expect(picture.bottom).toBeCloseTo(legend.getBoundingClientRect().top, 0);
  });

  // A box of no width still needs the gap in front of it, so the spacer went
  // onto a line of its own under a full last row.
  it('ends a justified wall on its last row when that row is exactly full', async () => {
    const screen = await render(
      <div style={{ width: 208 }}>
        <Gallery
          layout="justified"
          rowHeight={100}
          gap={8}
          items={[
            { src: OK, alt: 'A ridge', ratio: 1 },
            { src: OK, alt: 'A cliff', ratio: 1 }
          ]}
          label="Field notes"
        />
      </div>
    );
    const list = screen.getByRole('list').element();
    const tile = list.querySelector('li')!;

    expect(list.getBoundingClientRect().height).toBeCloseTo(tile.getBoundingClientRect().height, 0);
  });
});
