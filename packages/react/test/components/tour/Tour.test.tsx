import { Profiler } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { Tour } from 'neba';

/*
 * The reduced-motion answer, switchable per test. The media module keeps one
 * `MediaQueryList` per query for the life of the page, so the list is wrapped
 * once, before anything asks, and `matches` is read from here.
 */
let reduceMotion = false;
const matchMedia = window.matchMedia.bind(window);

window.matchMedia = (query: string) => {
  const list = matchMedia(query);

  if (!query.includes('prefers-reduced-motion')) {
    return list;
  }

  return new Proxy(list, {
    get(target, key) {
      if (key === 'matches') {
        return reduceMotion;
      }
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
};

const STEPS = [
  { target: '#tour-save', title: 'Save', content: 'This writes the change.' },
  { target: '#tour-deploy', title: 'Deploy', content: 'And this ships it.' },
  { title: 'That is all', content: 'Nothing else to point at.' }
];

function Page(props: React.ComponentProps<typeof Tour>) {
  return (
    <div>
      <button id="tour-save" type="button">
        Save
      </button>
      <button id="tour-deploy" type="button">
        Deploy
      </button>
      <Tour {...props} />
    </div>
  );
}

describe('Tour', () => {
  describe('scrolling to a step', () => {
    it('glides to the target, or jumps under a reduced-motion preference', async () => {
      const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});

      try {
        for (const [reduced, behavior] of [
          [false, 'smooth'],
          [true, 'auto']
        ] as const) {
          reduceMotion = reduced;
          scroll.mockClear();

          const screen = await render(<Page steps={STEPS} defaultOpen />);

          await expect.poll(() => scroll.mock.calls.length).toBeGreaterThan(0);
          expect(scroll.mock.calls[0][0]).toMatchObject({ behavior });

          await screen.unmount();
        }
      } finally {
        reduceMotion = false;
        scroll.mockRestore();
      }
    });
  });

  describe('rendering', () => {
    it('draws nothing until it is running', async () => {
      const screen = await render(<Page steps={STEPS} />);

      expect(screen.getByText('This writes the change.').query()).toBeNull();
    });

    it('draws the first step when it is', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      await expect.element(screen.getByText('Save').last()).toBeInTheDocument();
      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
    });

    // Inside an ancestor with a `backdrop-filter`, a `fixed` element is
    // positioned against that ancestor, so the dim stayed inside it.
    it('dims the page from the portal rather than from where the tour sits', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();

      const mask = document.querySelector('[aria-hidden="true"].fixed.z-40');

      expect(mask).not.toBeNull();
      expect(screen.container.contains(mask)).toBe(false);
    });

    it('counts the steps', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      await expect.element(screen.getByText('1 of 3')).toBeInTheDocument();
    });

    it('renders nothing at all with no steps', async () => {
      const screen = await render(<Page steps={[]} defaultOpen />);

      expect(screen.getByRole('dialog').query()).toBeNull();
    });
  });

  describe('walking through', () => {
    it('goes forward and back', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      await screen.getByRole('button', { name: 'Next' }).click();
      await expect.element(screen.getByText('And this ships it.')).toBeInTheDocument();

      await screen.getByRole('button', { name: 'Previous' }).click();
      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
    });

    // Previous is not on the first step, so going back to it took the button
    // that held the focus away, and the focus fell to the page.
    it('hands the focus to Next when Previous goes back to the first step', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      await screen.getByRole('button', { name: 'Next' }).click();
      await expect.element(screen.getByText('And this ships it.')).toBeInTheDocument();

      const previous = screen.getByRole('button', { name: 'Previous' });

      (previous.element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
      await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });

    // The card is rewritten in place and the focus stays on Next.
    it('says which step it moved to', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);
      const live = () =>
        screen.getByRole('dialog').element().querySelector('[aria-live="polite"]') as HTMLElement;

      await expect.element(screen.getByRole('dialog')).toBeInTheDocument();
      expect(live()).toHaveTextContent('Step 1: Save');

      await screen.getByRole('button', { name: 'Next' }).click();

      await expect.poll(() => live().textContent).toBe('Step 2: Deploy');
    });

    it('moves the card to the target of each step', async () => {
      const screen = await render(
        <div>
          <button id="tour-near" type="button">
            Near
          </button>
          <button id="tour-far" type="button" style={{ position: 'absolute', top: 400, left: 0 }}>
            Far
          </button>
          <Tour
            defaultOpen
            steps={[
              { target: '#tour-near', title: 'Near', side: 'bottom' },
              { target: '#tour-far', title: 'Far', side: 'bottom' }
            ]}
          />
        </div>
      );
      const card = () => screen.getByRole('dialog').element().getBoundingClientRect().top;

      await expect.poll(card).toBeLessThan(200);

      await screen.getByRole('button', { name: 'Next' }).click();

      await expect.poll(card).toBeGreaterThan(400);
    });

    it('centres the card of a step with no target', async () => {
      const screen = await render(
        <Tour defaultOpen steps={[{ title: 'Welcome', content: 'Nothing to point at.' }]} />
      );
      const centre = () => {
        const rect = screen.getByRole('dialog').element().getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      };

      await expect.poll(() => Math.abs(centre().x - window.innerWidth / 2)).toBeLessThan(2);
      await expect.poll(() => Math.abs(centre().y - window.innerHeight / 2)).toBeLessThan(2);
    });

    it('centres the card again on the way back to a step with no target', async () => {
      const screen = await render(
        <div>
          <button id="tour-corner" type="button" style={{ position: 'absolute', top: 0, left: 0 }}>
            Corner
          </button>
          <Tour
            defaultOpen
            steps={[{ title: 'Welcome' }, { target: '#tour-corner', title: 'Corner' }]}
          />
        </div>
      );
      const top = () => screen.getByRole('dialog').element().getBoundingClientRect().top;

      await screen.getByRole('button', { name: 'Next' }).click();
      await expect.poll(top).toBeLessThan(100);

      await screen.getByRole('button', { name: 'Previous' }).click();
      await expect
        .poll(() => {
          const rect = screen.getByRole('dialog').element().getBoundingClientRect();
          return Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        })
        .toBeLessThan(2);
    });

    it('does not re-render for a scroll that leaves its target where it was', async () => {
      let commits = 0;
      const screen = await render(
        <div>
          <div data-testid="pane" style={{ height: 60, overflow: 'auto' }}>
            <div style={{ height: 600 }} />
          </div>
          <Profiler id="tour" onRender={() => (commits += 1)}>
            <Page steps={STEPS} defaultOpen />
          </Profiler>
        </div>
      );

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, 100));

      const before = commits;
      const pane = screen.getByTestId('pane').element();

      for (let top = 10; top <= 50; top += 10) {
        pane.scrollTop = top;
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      }

      expect(commits).toBe(before);
    });

    it('draws a step whose selector cannot be parsed rather than throwing', async () => {
      const screen = await render(
        <Page steps={[{ target: '#1-intro', title: 'Intro', content: 'Welcome.' }]} defaultOpen />
      );

      await expect.element(screen.getByText('Welcome.')).toBeInTheDocument();
    });

    it('names the close button with a word of its own', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen closeLabel="End the tour" />);

      await expect
        .element(screen.getByRole('button', { name: 'End the tour' }))
        .toBeInTheDocument();
    });

    it('offers no Previous on the first step', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      expect(screen.getByRole('button', { name: 'Previous' }).query()).toBeNull();
    });

    it('turns Next into Done on the last one', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen defaultStep={2} />);

      await expect.element(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Next' }).query()).toBeNull();
    });

    it('reports the step it moved to', async () => {
      const onStepChange = vi.fn();
      const screen = await render(<Page steps={STEPS} defaultOpen onStepChange={onStepChange} />);

      await screen.getByRole('button', { name: 'Next' }).click();

      expect(onStepChange).toHaveBeenCalledWith(1);
    });

    it('stays where a controlled step puts it', async () => {
      const screen = await render(
        <Page steps={STEPS} defaultOpen step={0} onStepChange={() => {}} />
      );

      await screen.getByRole('button', { name: 'Next' }).click();

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
    });
  });

  describe('ending', () => {
    it('finishes on the last step and closes', async () => {
      const onFinish = vi.fn();
      const onOpenChange = vi.fn();
      const screen = await render(
        <Page
          steps={STEPS}
          defaultOpen
          defaultStep={2}
          onFinish={onFinish}
          onOpenChange={onOpenChange}
        />
      );

      await screen.getByRole('button', { name: 'Done' }).click();

      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('skips out of the middle', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(<Page steps={STEPS} defaultOpen onOpenChange={onOpenChange} />);

      await screen.getByRole('button', { name: 'Skip' }).click();

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('offers no Skip on the last step', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen defaultStep={2} />);

      expect(screen.getByRole('button', { name: 'Skip' }).query()).toBeNull();
    });

    it('ends on Escape', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(<Page steps={STEPS} defaultOpen onOpenChange={onOpenChange} />);

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');

      await expect.element(screen.getByText('This writes the change.')).not.toBeInTheDocument();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    // A tour that has to be walked to its end is only left through its own
    // buttons.
    it('keeps going on Escape when it is not dismissible', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <Page steps={STEPS} defaultOpen dismissible={false} onOpenChange={onOpenChange} />
      );

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(screen.getByText('This writes the change.').query()).not.toBeNull();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('drops the Skip button when it is turned off', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen skippable={false} />);

      expect(screen.getByRole('button', { name: 'Skip' }).query()).toBeNull();
    });
  });

  describe('the mask', () => {
    it('never takes the pointer, so the page stays usable', async () => {
      const screen = await render(<Page steps={STEPS} defaultOpen />);

      await screen.getByRole('button', { name: 'Deploy' }).click();

      await expect.element(screen.getByText('This writes the change.')).toBeInTheDocument();
    });
  });
  describe('slots', () => {
    it('puts a class name on the card and on every part it was given one for', async () => {
      const screen = await render(
        <Page
          steps={STEPS}
          defaultOpen
          className="card-class"
          classNames={{
            mask: 'slot-mask',
            title: 'slot-title',
            description: 'slot-description',
            close: 'slot-close',
            footer: 'slot-footer'
          }}
        />
      );

      const title = screen.getByRole('heading', { name: 'Save' });

      await expect.element(title).toHaveClass('slot-title');
      expect(screen.getByText('This writes the change.').element()).toHaveClass('slot-description');

      const card = title.element().closest('.card-class');

      expect(card).not.toBeNull();
      expect(card?.querySelector('.slot-close')).not.toBeNull();
      expect(card?.querySelector('.slot-footer')).not.toBeNull();
    });

    /** The mask is a sibling of the card, so nothing written against it reaches. */
    it('reaches the mask, which sits outside the card', async () => {
      const screen = await render(
        <Page steps={STEPS} defaultOpen classNames={{ mask: 'slot-mask' }} />
      );

      await expect.element(screen.getByRole('heading', { name: 'Save' })).toBeInTheDocument();
      expect(document.querySelector('.slot-mask')).not.toBeNull();
    });

    it('draws no mask class when the mask is off', async () => {
      const screen = await render(
        <Page steps={STEPS} defaultOpen mask={false} classNames={{ mask: 'slot-mask' }} />
      );

      await expect.element(screen.getByRole('heading', { name: 'Save' })).toBeInTheDocument();
      expect(document.querySelector('.slot-mask')).toBeNull();
    });
  });
});
