/**
 * How a handle that is dragged answers the press, measured with the
 * stylesheet on.
 *
 * Press is instant and release is slow. A Panes handle, a Sidebar's edge and a
 * DataTable column's boundary lit up over the full duration on a press, and a
 * finger on a `touch-none` handle may never set `:active` at all, so the mark
 * a drag puts on its target is what makes the press instant.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { DataTable, Pane, Panes, Sidebar } from 'neba';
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

/** Every duration the element's transition lists, in the order it lists them. */
function durations(element: Element, pseudo?: string) {
  return getComputedStyle(element, pseudo).transitionDuration.split(', ');
}

/** Whether nothing the element transitions takes any time. */
function instant(element: Element, pseudo?: string) {
  return durations(element, pseudo).every((duration) => parseFloat(duration) === 0);
}

describe('a handle that is dragged', () => {
  it('lights on the frame of the press and drains on the release (Panes)', async () => {
    const screen = await render(
      <Panes resizable style={{ height: 200 }}>
        <Pane>One</Pane>
        <Pane>Two</Pane>
      </Panes>
    );
    const handle = screen.getByRole('separator').element() as HTMLElement;
    const line = handle.querySelector('span')!;

    expect(instant(handle)).toBe(false);
    expect(instant(line)).toBe(false);

    handle.dataset.dragging = 'true';

    expect(instant(handle)).toBe(true);
    expect(instant(line)).toBe(true);

    delete handle.dataset.dragging;

    expect(instant(handle)).toBe(false);
  });

  it('lights on the frame of the press and drains on the release (Sidebar)', async () => {
    const screen = await render(<Sidebar resizable>Navigation</Sidebar>);
    const handle = screen.getByRole('separator').element() as HTMLElement;

    expect(instant(handle)).toBe(false);

    handle.dataset.dragging = 'true';

    expect(instant(handle)).toBe(true);
  });

  it('lights on the frame of the press and drains on the release (DataTable)', async () => {
    const screen = await render(
      <DataTable
        resizable
        headers={[
          { key: 'name', label: 'Name', width: 160 },
          { key: 'city', label: 'City' }
        ]}
        items={[{ id: 'a', name: 'Ada', city: 'Seoul' }]}
        getRowKey={(row) => row.id}
      />
    );
    const handle = screen.getByRole('separator').first().element() as HTMLElement;

    expect(instant(handle, '::after')).toBe(false);

    handle.dataset.dragging = 'true';

    expect(instant(handle, '::after')).toBe(true);
  });
});
