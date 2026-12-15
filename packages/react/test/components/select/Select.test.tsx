import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { Select } from 'neba';

/*
 * Base UI's row, counting its renders and otherwise untouched. Whether a row
 * renders again is the whole of what one test below is about, and nothing in
 * the document changes when it does.
 */
const itemRenders = vi.hoisted(() => ({ count: 0 }));

vi.mock('@base-ui/react/select', async (importOriginal) => {
  const original = await importOriginal<typeof import('@base-ui/react/select')>();
  const Item = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof original.Select.Item>>(
    function Item(props, ref) {
      itemRenders.count += 1;

      return <original.Select.Item ref={ref} {...props} />;
    }
  );

  return { ...original, Select: { ...original.Select, Item } };
});

const PLANS = [
  { value: 'starter', label: 'Starter' },
  { value: 'team', label: 'Team' },
  { value: 'enterprise', label: 'Enterprise', disabled: true }
];

describe('Select', () => {
  describe('rendering', () => {
    it('renders a combobox named by its label', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" />);

      await expect.element(screen.getByRole('combobox', { name: 'Plan' })).toBeInTheDocument();
    });

    // A Select with no visible label, in a table cell, is named on the component.
    it('names the combobox by an aria-label written on the component', async () => {
      const screen = await render(
        <>
          <Select items={PLANS} aria-label="Plan" />
          <span id="tier">Tier</span>
          <Select items={PLANS} aria-labelledby="tier" />
        </>
      );

      await expect.element(screen.getByRole('combobox', { name: 'Plan' })).toBeInTheDocument();
      await expect.element(screen.getByRole('combobox', { name: 'Tier' })).toBeInTheDocument();
    });

    it('shows the placeholder while nothing is chosen', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" placeholder="Pick one" />);

      await expect.element(screen.getByText('Pick one')).toBeInTheDocument();
    });

    it("shows the chosen option's label rather than its value", async () => {
      const screen = await render(<Select items={PLANS} label="Plan" defaultValue="team" />);

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Team');
      expect(screen.getByRole('combobox').element().textContent).not.toContain('team');
    });

    it('falls back to the value when an option has no label', async () => {
      const screen = await render(
        <Select items={[{ value: 'kr' }]} label="Country" defaultValue="kr" />
      );

      await expect.element(screen.getByText('kr')).toBeInTheDocument();
    });

    it('renders the description', async () => {
      const screen = await render(
        <Select items={PLANS} label="Plan" description="Change it any time." />
      );

      await expect.element(screen.getByText('Change it any time.')).toBeInTheDocument();
    });

    it('reflects a changed label on re-render', async () => {
      const screen = await render(<Select items={PLANS} label="Before" />);

      await screen.rerender(<Select items={PLANS} label="After" />);

      await expect.element(screen.getByText('After')).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });

    it('keeps caller-supplied class names on the field wrapper', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" className="my-own-class" />);

      expect(screen.getByText('Plan').element().closest('.my-own-class')).not.toBeNull();
    });
  });

  describe('behaviour', () => {
    it('opens the list and chooses an option', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <Select items={PLANS} label="Plan" placeholder="Pick one" onValueChange={onValueChange} />
      );

      await screen.getByRole('combobox').click();

      await expect.element(screen.getByRole('option', { name: 'Team' })).toBeInTheDocument();

      await screen.getByRole('option', { name: 'Team' }).click();

      expect(onValueChange).toHaveBeenCalledWith('team');
      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Team');
    });

    it('marks a disabled option as unavailable', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" />);

      await screen.getByRole('combobox').click();

      await expect
        .element(screen.getByRole('option', { name: 'Enterprise' }))
        .toHaveAttribute('aria-disabled', 'true');
    });

    it('honours a controlled value', async () => {
      const screen = await render(
        <Select items={PLANS} label="Plan" value="team" onValueChange={() => {}} />
      );

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Team');

      await screen.rerender(
        <Select items={PLANS} label="Plan" value="starter" onValueChange={() => {}} />
      );

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Starter');
    });

    it('starts open with defaultOpen', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" defaultOpen />);

      await expect.element(screen.getByRole('option', { name: 'Team' })).toBeVisible();
      await expect.element(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    });

    it('honours a controlled open state, and reports the reader closing it', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <Select items={PLANS} label="Plan" open onOpenChange={onOpenChange} />
      );
      const trigger = screen.getByRole('combobox');

      await expect.element(screen.getByRole('option', { name: 'Team' })).toBeVisible();

      await userEvent.keyboard('{Escape}');

      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');

      await screen.rerender(
        <Select items={PLANS} label="Plan" open={false} onOpenChange={onOpenChange} />
      );

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('does not open when disabled', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" disabled />);

      await expect.element(screen.getByRole('combobox')).toBeDisabled();
      expect(screen.getByRole('option', { name: 'Team' }).query()).toBeNull();
    });

    // Base UI mounts the rows once the trigger has had the focus and keeps them,
    // and they were new elements on every render of the Select after that: a
    // Select of 250 countries rendered 250 rows on every keystroke in the form.
    it('does not render its rows again when nothing they show has changed', async () => {
      const rows = Array.from({ length: 20 }, (_, index) => ({
        value: index,
        label: `Row ${index}`
      }));
      const screen = await render(<Select items={rows} label="Row" description="One" />);

      (screen.getByRole('combobox').element() as HTMLElement).focus();
      await expect.poll(() => itemRenders.count).toBeGreaterThanOrEqual(rows.length);

      const before = itemRenders.count;

      await screen.rerender(<Select items={rows} label="Row" description="Two" />);
      await expect.element(screen.getByText('Two')).toBeInTheDocument();

      expect(itemRenders.count).toBe(before);

      await screen.rerender(
        <Select items={rows} label="Row" description="Two" classNames={{ item: 'my-row' }} />
      );

      await expect.poll(() => itemRenders.count).toBeGreaterThanOrEqual(before + rows.length);
    });
  });

  describe('multiple', () => {
    it('collects several options and keeps the list open while it does', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <Select multiple items={PLANS} label="Plans" onValueChange={onValueChange} />
      );
      const trigger = screen.getByRole('combobox');

      await trigger.click();
      await expect.element(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable');

      await screen.getByRole('option', { name: 'Starter' }).click();
      expect(onValueChange).toHaveBeenLastCalledWith(['starter']);

      await screen.getByRole('option', { name: 'Team' }).click();
      expect(onValueChange).toHaveBeenLastCalledWith(['starter', 'team']);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.element(trigger).toHaveTextContent('Starter, Team');
    });

    it('takes a chosen option back on a second press', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <Select
          multiple
          items={PLANS}
          label="Plans"
          defaultValue={['starter', 'team']}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('combobox').click();
      await screen.getByRole('option', { name: 'Starter' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith(['team']);
      await expect
        .element(screen.getByRole('option', { name: 'Starter' }))
        .toHaveAttribute('aria-selected', 'false');
      await expect
        .element(screen.getByRole('option', { name: 'Team' }))
        .toHaveAttribute('aria-selected', 'true');
    });

    it('honours a controlled array, and reads null as nothing chosen', async () => {
      const screen = await render(
        <Select
          multiple
          items={PLANS}
          label="Plans"
          placeholder="Pick some"
          value={null}
          onValueChange={() => {}}
        />
      );

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Pick some');

      await screen.rerender(
        <Select
          multiple
          items={PLANS}
          label="Plans"
          placeholder="Pick some"
          value={['team', 'starter']}
          onValueChange={() => {}}
        />
      );

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Team, Starter');
    });

    it('submits one entry per value under its name', async () => {
      const screen = await render(
        <form aria-label="Order">
          <Select
            multiple
            items={PLANS}
            label="Plans"
            name="plan"
            defaultValue={['starter', 'team']}
          />
        </form>
      );
      const form = screen.getByRole('form').element() as HTMLFormElement;

      expect(new FormData(form).getAll('plan')).toEqual(['starter', 'team']);
    });

    it('closes on a choice when closeOnSelect is on', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <Select multiple closeOnSelect items={PLANS} label="Plans" onOpenChange={onOpenChange} />
      );
      const trigger = screen.getByRole('combobox');

      await trigger.click();
      await screen.getByRole('option', { name: 'Team' }).click();

      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.element(trigger).toHaveTextContent('Team');
    });
  });

  describe('closeOnSelect', () => {
    it('keeps a single select open after a choice when it is off', async () => {
      const onValueChange = vi.fn();
      const onOpenChange = vi.fn();
      const screen = await render(
        <Select
          closeOnSelect={false}
          items={PLANS}
          label="Plan"
          onValueChange={onValueChange}
          onOpenChange={onOpenChange}
        />
      );
      const trigger = screen.getByRole('combobox');

      await trigger.click();
      await screen.getByRole('option', { name: 'Team' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith('team');
      expect(onOpenChange).not.toHaveBeenCalledWith(false);
      await expect.element(trigger).toHaveTextContent('Team');
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');

      await screen.getByRole('option', { name: 'Starter' }).click();
      expect(onValueChange).toHaveBeenLastCalledWith('starter');
      await expect
        .element(screen.getByRole('option', { name: 'Team' }))
        .toHaveAttribute('aria-selected', 'false');
    });

    it('still closes on Escape', async () => {
      const screen = await render(<Select closeOnSelect={false} items={PLANS} label="Plan" />);
      const trigger = screen.getByRole('combobox');

      await trigger.click();
      await screen.getByRole('option', { name: 'Team' }).click();
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');

      await userEvent.keyboard('{Escape}');

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('indicator', () => {
    /** The box a `checkbox` row draws: the tick inside it, drawn along its length. */
    const boxOf = (option: Element) => option.querySelector('path[pathLength="1"]');
    /** The ring a `radio` row draws. */
    const ringOf = (option: Element) => option.querySelector('.neba-radio-dot');
    /** Anything drawn in the row's tick slot: a tick, a box or a ring. */
    const markOf = (option: Element) => option.querySelector('svg, .neba-radio-dot');

    it('ticks only the chosen row by default', async () => {
      const screen = await render(
        <Select items={PLANS} label="Plan" defaultValue="team" defaultOpen />
      );
      const team = screen.getByRole('option', { name: 'Team' });

      await expect.element(team).toHaveAttribute('aria-selected', 'true');
      expect(markOf(team.element())).not.toBeNull();
      expect(markOf(screen.getByRole('option', { name: 'Starter' }).element())).toBeNull();
    });

    it('draws a box on every row of a multiple select by default', async () => {
      const screen = await render(
        <Select multiple items={PLANS} label="Plans" defaultValue={['team']} defaultOpen />
      );
      const options = screen.getByRole('option').elements();

      await expect.element(screen.getByRole('option', { name: 'Team' })).toBeVisible();
      expect(options).toHaveLength(PLANS.length);

      for (const option of options) {
        expect(boxOf(option)).not.toBeNull();
        expect(boxOf(option)?.closest('[aria-hidden="true"]')).not.toBeNull();
      }
    });

    it('draws a ring on every row with indicator="radio"', async () => {
      const screen = await render(
        <Select indicator="radio" items={PLANS} label="Plan" defaultValue="team" defaultOpen />
      );
      const options = screen.getByRole('option').elements();

      await expect.element(screen.getByRole('option', { name: 'Team' })).toBeVisible();

      for (const option of options) {
        expect(ringOf(option)).not.toBeNull();
        expect(boxOf(option)).toBeNull();
      }
    });

    it('ticks only the chosen rows of a multiple select with indicator="check"', async () => {
      const screen = await render(
        <Select
          multiple
          indicator="check"
          items={PLANS}
          label="Plans"
          defaultValue={['team']}
          defaultOpen
        />
      );
      const team = screen.getByRole('option', { name: 'Team' });

      await expect.element(team).toBeVisible();
      expect(markOf(team.element())).not.toBeNull();
      expect(boxOf(team.element())).toBeNull();
      expect(markOf(screen.getByRole('option', { name: 'Starter' }).element())).toBeNull();
    });

    // A ring says "one of these", which a multiple select is not; the types
    // refuse it, and a caller without them still gets the box.
    it('draws the control `multiple` calls for, whichever one was named', async () => {
      const screen = await render(
        <Select
          multiple
          // @ts-expect-error -- `radio` is not an indicator of a multiple select
          indicator="radio"
          items={PLANS}
          label="Plans"
          defaultOpen
        />
      );
      const starter = screen.getByRole('option', { name: 'Starter' });

      await expect.element(starter).toBeVisible();
      expect(boxOf(starter.element())).not.toBeNull();
      expect(ringOf(starter.element())).toBeNull();
    });
  });

  describe('groups', () => {
    const ZONES = [
      { value: 'seoul', label: 'Seoul', group: 'Asia' },
      { value: 'tokyo', label: 'Tokyo', group: 'Asia' },
      { value: 'paris', label: 'Paris', group: 'Europe' }
    ];

    it('puts a heading over each run of options', async () => {
      const screen = await render(<Select items={ZONES} label="Time zone" />);

      await screen.getByRole('combobox').click();

      await expect.element(screen.getByRole('group', { name: 'Asia' })).toBeInTheDocument();
      await expect.element(screen.getByRole('group', { name: 'Europe' })).toBeInTheDocument();
    });

    it('leaves the heading unpickable', async () => {
      const screen = await render(<Select items={ZONES} label="Time zone" />);

      await screen.getByRole('combobox').click();

      await expect.element(screen.getByRole('option', { name: 'Seoul' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Asia' }).query()).toBeNull();
    });

    it('leaves an ungrouped run outside any group', async () => {
      // The two shapes in one list: a group is a run of adjacent options, so
      // the ones with no `group` stay where the array put them.
      const screen = await render(
        <Select items={[{ value: 'any', label: 'Anywhere' }, ...ZONES]} label="Time zone" />
      );

      await screen.getByRole('combobox').click();

      const anywhere = screen.getByRole('option', { name: 'Anywhere' });

      await expect.element(anywhere).toBeInTheDocument();
      expect(anywhere.element().closest('[role="group"]')).toBeNull();
      expect(
        screen.getByRole('option', { name: 'Seoul' }).element().closest('[role="group"]')
      ).not.toBeNull();
    });

    it('still shows a grouped option in the trigger by its label', async () => {
      const screen = await render(<Select items={ZONES} label="Time zone" defaultValue="paris" />);

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Paris');
    });
  });

  describe('validation', () => {
    it('renders the error message', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" error="Choose a plan." />);

      await expect.element(screen.getByText('Choose a plan.')).toBeInTheDocument();
    });

    it('re-points the colour family at danger when invalid', async () => {
      const screen = await render(
        <Select items={PLANS} label="Plan" color="success" error="Choose a plan." />
      );
      const root = screen
        .getByText('Plan', { exact: true })
        .element()
        .closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-ring')).toBe('var(--neba-danger-ring)');
    });
  });

  describe('style props', () => {
    it('is drawn on the same shell as a TextField', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" />);
      const trigger = screen.getByRole('combobox').element();

      expect(trigger).toHaveClass('min-h-8');
      expect(trigger).toHaveClass('px-4');
      expect(trigger).toHaveClass('border');
    });

    it('changes height with size but not with density', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" size="lg" />);

      expect(screen.getByRole('combobox').element()).toHaveClass('min-h-10');

      await screen.rerender(<Select items={PLANS} label="Plan" size="lg" density="compact" />);
      const trigger = screen.getByRole('combobox').element();

      expect(trigger).toHaveClass('min-h-10');
      expect(trigger).toHaveClass('px-3');
    });

    /**
     * The popup is portalled to the end of `<body>`, so nothing declared on the
     * Field reaches it. Without its own slots every `var(--n-*)` in the popup
     * resolved to nothing: the border fell back to `currentColor` — a black
     * hairline — and the highlight on a hovered row did not light at all.
     */
    it('carries its own colour slots, because it renders outside the field', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" color="info" />);

      await screen.getByRole('combobox').click();
      await expect.element(screen.getByRole('listbox')).toBeInTheDocument();

      const popup = screen.getByRole('listbox').element() as HTMLElement;

      expect(popup.closest('[class*="neba-scope"]')).toBeNull();
      expect(popup.style.getPropertyValue('--n-line')).toBe('var(--neba-info-line)');
      expect(popup.style.getPropertyValue('--n-soft-hover')).toBe('var(--neba-info-soft-hover)');
      expect(popup.style.getPropertyValue('--n-accent')).toBe('var(--neba-info-accent)');
      expect(popup.style.getPropertyValue('--n-panel-press')).toBe('var(--neba-panel-press)');
    });

    /**
     * Every other floating surface in the library fades in and out; this one did
     * not, so a list of options arrived in one frame while the calendar hanging
     * off the DatePicker beside it took 160ms.
     */
    it('fades in and out, the way every other popup does', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" />);

      await screen.getByRole('combobox').click();
      await expect.element(screen.getByRole('listbox')).toBeInTheDocument();

      const popup = screen.getByRole('listbox').element();

      expect(popup.className).toContain('transition:opacity');
      expect(popup).toHaveClass('data-[starting-style]:opacity-0');
      expect(popup).toHaveClass('data-[ending-style]:opacity-0');
    });

    it('follows the danger family into the popup when invalid', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" error="Pick one" />);

      await screen.getByRole('combobox').click();
      await expect.element(screen.getByRole('listbox')).toBeInTheDocument();

      expect(
        (screen.getByRole('listbox').element() as HTMLElement).style.getPropertyValue('--n-line')
      ).toBe('var(--neba-danger-line)');
    });

    it('keeps the sheet undyed while colouring the edge', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" color="info" />);
      const root = screen.getByText('Plan').element().closest('[style]') as HTMLElement;

      expect(root.style.getPropertyValue('--n-panel')).toBe('var(--neba-panel)');
      expect(root.style.getPropertyValue('--n-line')).toBe('var(--neba-info-line)');
    });

    it('stretches to the container when full width', async () => {
      const screen = await render(<Select items={PLANS} label="Plan" fullWidth />);
      const root = screen.getByText('Plan').element().closest('[style]') as HTMLElement;

      expect(root).toHaveClass('w-full');
      expect(root).not.toHaveClass('inline-flex');
    });
  });

  /**
   * A select that is not `fullWidth` is sized by its content, so the trigger
   * would grow and shrink every time a shorter option was chosen — and the
   * option being reached for would move mid-click. The trigger therefore carries
   * a hidden stack of every label it could ever show, which pins its width to
   * the widest of them.
   *
   * Nothing here measures a width: no stylesheet is loaded in this run, so the
   * assertions are about the markup that does the reserving.
   */
  describe('width', () => {
    const CITIES = [
      { value: 'kr', label: 'Seoul' },
      { value: 'us', label: 'Washington DC' },
      { value: 'de' }
    ];

    const sizerOf = (root: HTMLElement) =>
      root.querySelector('[aria-hidden="true"].invisible') as HTMLElement;

    const samplesOf = (root: HTMLElement) =>
      [...sizerOf(root).children].map((child) => child.getAttribute('data-sample'));

    it('reserves room for the widest label, chosen or not', async () => {
      const screen = await render(<Select items={CITIES} label="Region" defaultValue="kr" />);

      expect(samplesOf(screen.getByRole('combobox').element() as HTMLElement)).toContain(
        'Washington DC'
      );
    });

    // Only the widest label reserves anything, so a list of two hundred and
    // fifty countries was two hundred and fifty boxes laid out for one.
    it('lays out only the labels that could be the widest', async () => {
      const screen = await render(
        <Select
          items={[
            { value: 'kr', label: 'Korea' },
            { value: 'bo', label: 'Bolivia (Plurinational State of)' },
            { value: 'gb', label: 'United Kingdom of Great Britain and Northern Ireland' },
            { value: 'td', label: 'Chad' }
          ]}
          label="Country"
        />
      );

      expect(samplesOf(screen.getByRole('combobox').element() as HTMLElement)).toEqual([
        'Bolivia (Plurinational State of)',
        'United Kingdom of Great Britain and Northern Ireland'
      ]);
    });

    // Inside a box sized by its content, a full-width select is still as wide
    // as its widest label, so it keeps the reservation too.
    it('keeps reserving the widest label when it is full width', async () => {
      const screen = await render(
        <Select items={CITIES} label="Region" defaultValue="kr" fullWidth />
      );

      expect(samplesOf(screen.getByRole('combobox').element() as HTMLElement)).toContain(
        'Washington DC'
      );
    });

    it('reserves room for the placeholder too', async () => {
      const screen = await render(
        <Select items={CITIES} label="Region" placeholder="Choose a region" />
      );

      expect(samplesOf(screen.getByRole('combobox').element() as HTMLElement)).toContain(
        'Choose a region'
      );
    });

    it('follows a changed item list', async () => {
      const screen = await render(<Select items={CITIES} label="Region" />);

      await screen.rerender(<Select items={[{ value: 'jp', label: 'Tokyo' }]} label="Region" />);

      expect(samplesOf(screen.getByRole('combobox').element() as HTMLElement)).toEqual(['Tokyo']);
    });

    /**
     * Drawn as generated content off a data attribute rather than as text
     * nodes. It lays out identically, so it reserves the same width — and it
     * leaves nothing for a `getByText` or a find-in-page to trip over, which is
     * what would otherwise make every query for a chosen option ambiguous.
     */
    it('reserves the width without putting the words in the document', async () => {
      const screen = await render(<Select items={CITIES} label="Region" defaultValue="kr" />);
      const trigger = screen.getByRole('combobox').element() as HTMLElement;

      expect(trigger.textContent).toBe('Seoul');
      expect(screen.getByText('Washington DC').query()).toBeNull();
      expect([...sizerOf(trigger).children].every((child) => child.textContent === '')).toBe(true);
    });

    it('keeps the sizer out of sight and out of the accessibility tree', async () => {
      const screen = await render(<Select items={CITIES} label="Region" defaultValue="kr" />);
      const sizer = sizerOf(screen.getByRole('combobox').element() as HTMLElement);

      expect(sizer).toHaveAttribute('aria-hidden', 'true');
      // Not `hidden` and not `display:none`, either of which would stop it
      // being laid out and so stop it reserving anything. Clipped to no height
      // instead, so it costs width and nothing else.
      expect(sizer).toHaveClass('invisible');
      expect(sizer).toHaveClass('h-0');
      expect(sizer).toHaveClass('overflow-hidden');
    });

    it('renders a node label for real, since there is nothing to measure in an attribute', async () => {
      const screen = await render(
        <Select items={[{ value: 'kr', label: <em>Seoul</em> }]} label="Region" />
      );
      const sizer = sizerOf(screen.getByRole('combobox').element() as HTMLElement);

      expect(sizer.textContent).toBe('Seoul');
    });

    // A node label was laid out whatever it said, so a country list whose
    // labels each carried a flag fetched every flag before it was opened.
    it('lays out only the node labels whose text could be the widest', async () => {
      const flag = (code: string) => <img alt="" data-flag={code} />;
      const screen = await render(
        <Select
          items={[
            {
              value: 'kr',
              label: <span>{flag('kr')} Korea</span>
            },
            {
              value: 'gb',
              label: <span>{flag('gb')} United Kingdom of Great Britain and Northern Ireland</span>
            },
            {
              value: 'td',
              label: <span>{flag('td')} Chad</span>
            }
          ]}
          label="Country"
        />
      );
      const sizer = sizerOf(screen.getByRole('combobox').element() as HTMLElement);

      expect(
        [...sizer.querySelectorAll('img')].map((image) => image.getAttribute('data-flag'))
      ).toEqual(['gb']);
    });

    // Nothing to read, so nothing to rank it by: a picture, or a component
    // that draws its own words.
    it('keeps a node label with no text in it', async () => {
      const screen = await render(
        <Select
          items={[
            { value: 'kr', label: <img alt="" data-flag="kr" /> },
            { value: 'gb', label: 'United Kingdom of Great Britain and Northern Ireland' }
          ]}
          label="Region"
        />
      );
      const sizer = sizerOf(screen.getByRole('combobox').element() as HTMLElement);

      expect(sizer.querySelector('img')).toHaveAttribute('data-flag', 'kr');
    });

    it('leaves the column shrinkable, so a narrow container still wins', async () => {
      const screen = await render(<Select items={CITIES} label="Region" fullWidth />);
      const column = sizerOf(screen.getByRole('combobox').element() as HTMLElement)
        .parentElement as HTMLElement;

      expect(column).toHaveClass('min-w-0');
      expect(column).toHaveClass('flex-1');
    });
  });

  describe('forwarded props', () => {
    it('passes an unknown prop to the root', async () => {
      const screen = await render(<Select items={PLANS} data-analytics="plan" />);

      expect(screen.container.querySelector('[data-analytics="plan"]')).not.toBeNull();
    });
  });

  describe('autofill', () => {
    const COUNTRIES = [
      { value: 'kr', label: 'Korea' },
      { value: 'jp', label: 'Japan' }
    ];

    /** What a browser does to the input it autofills. */
    function autofill(input: HTMLInputElement, text: string) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    it('writes autoComplete on the input that submits the value', async () => {
      const screen = await render(
        <form aria-label="Address">
          <Select items={COUNTRIES} label="Country" name="country" autoComplete="country" />
        </form>
      );
      const input = screen.getByRole('form').element().querySelector('input[name="country"]');

      expect(input).toHaveAttribute('autocomplete', 'country');
    });

    it('chooses the option a browser fills in', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <form aria-label="Address">
          <Select
            items={COUNTRIES}
            label="Country"
            name="country"
            autoComplete="country"
            onValueChange={onValueChange}
          />
        </form>
      );
      const input = screen
        .getByRole('form')
        .element()
        .querySelector('input[name="country"]') as HTMLInputElement;

      autofill(input, 'Japan');

      await expect.element(screen.getByRole('combobox')).toHaveTextContent('Japan');
      expect(onValueChange).toHaveBeenCalledWith('jp');
    });
  });
  describe('slots', () => {
    it('puts a class name on every part it was given one for', async () => {
      const screen = await render(
        <Select
          items={PLANS}
          label="Plan"
          description="Change it any time."
          error="Required"
          classNames={{
            label: 'slot-label',
            control: 'slot-control',
            description: 'slot-description',
            error: 'slot-error'
          }}
        />
      );

      expect(screen.getByRole('combobox').element()).toHaveClass('slot-control');
      expect(screen.getByText('Plan').element()).toHaveClass('slot-label');
      expect(screen.getByText('Change it any time.').element()).toHaveClass('slot-description');
      expect(screen.getByText('Required').element()).toHaveClass('slot-error');
    });

    /** The popup is portalled, so nothing written against the root reaches it. */
    it('reaches the portalled popup and its rows', async () => {
      const screen = await render(
        <Select
          items={PLANS}
          label="Plan"
          classNames={{ popup: 'slot-popup', item: 'slot-item' }}
        />
      );

      await screen.getByRole('combobox').click();

      await expect.element(screen.getByRole('listbox')).toHaveClass('slot-popup');
      expect(screen.getByRole('option', { name: 'Team' }).element()).toHaveClass('slot-item');
    });

    it('leaves the root to `className`', async () => {
      const screen = await render(
        <Select
          items={PLANS}
          label="Plan"
          className="root-class"
          classNames={{ control: 'control-class' }}
        />
      );
      const trigger = screen.getByRole('combobox').element();

      expect(trigger).not.toHaveClass('root-class');
      expect(trigger.closest('.root-class')).not.toBeNull();
    });
  });

  describe('label placement', () => {
    it('names the trigger from a notched label', async () => {
      const screen = await render(<Select items={PLANS} labelPlacement="notch" label="Plan" />);

      await expect.element(screen.getByRole('combobox', { name: 'Plan' })).toBeInTheDocument();
    });

    // The trigger is a `<button>`, and a `<label>` inside one is not allowed.
    it('keeps the notched label outside the trigger', async () => {
      const screen = await render(<Select items={PLANS} labelPlacement="notch" label="Plan" />);
      const trigger = screen.getByRole('combobox', { name: 'Plan' }).element();

      expect(trigger.querySelector('label')).toBeNull();
      expect(trigger.parentElement?.querySelector('.neba-notch label')).toHaveTextContent('Plan');
    });

    it('lets a floating label rest while nothing is chosen, and makes room for it', async () => {
      const screen = await render(
        <Select items={PLANS} labelPlacement="float" label="Billing plan" placeholder="Pick" />
      );
      const trigger = screen.getByRole('combobox', { name: 'Billing plan' }).element();

      expect(trigger).toHaveClass('neba-float-control');
      expect(trigger.querySelector('[data-sample="Billing plan"]')).not.toBeNull();
      expect(screen.container.querySelector('.neba-notch')).toHaveClass('neba-notch-float');
    });

    // A filter on an element makes it the root of every backdrop filter under
    // it, so a filter on the frame left the trigger's frosted blur nothing but
    // the frame to blur.
    it('desaturates a read-only trigger and its edge rather than the frame around them', async () => {
      const screen = await render(
        <Select items={PLANS} labelPlacement="notch" label="Plan" defaultValue="pro" readOnly />
      );
      const trigger = screen.getByRole('combobox').element();

      await expect.element(screen.getByRole('combobox')).toBeInTheDocument();
      expect(trigger.className).toContain('[filter:saturate(0.55)]');
      expect(trigger.parentElement?.className).not.toContain('filter');
      expect(trigger.parentElement?.querySelector('.neba-notch')?.className).toContain(
        '[filter:saturate(0.55)]'
      );
    });

    it('keeps a floating label in the notch beside a start icon', async () => {
      const screen = await render(
        <Select items={PLANS} labelPlacement="float" label="Plan" startIcon={<svg />} />
      );

      expect(screen.getByRole('combobox', { name: 'Plan' }).element()).not.toHaveClass(
        'neba-float-control'
      );
    });
  });
});
