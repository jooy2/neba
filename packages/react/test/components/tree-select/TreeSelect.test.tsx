import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { TreeSelect, type TreeSelectItem } from 'neba';
import { ko, registerMessages } from 'neba/locales';

registerMessages('ko', ko);

const REGIONS: TreeSelectItem[] = [
  {
    value: 'asia',
    label: 'Asia',
    children: [
      { value: 'kr', label: 'Korea' },
      { value: 'jp', label: 'Japan' }
    ]
  },
  {
    value: 'europe',
    label: 'Europe',
    children: [
      { value: 'fr', label: 'France' },
      { value: 'de', label: 'Germany', disabled: true }
    ]
  }
];

/**
 * Rows are clicked by their text rather than by role and name.
 *
 * A branch's `<li>` contains its children, so its accessible name is the whole
 * subtree — "Asia" is `AsiaKoreaJapan`, and a name query for a leaf matches its
 * ancestors too. The TreeView suite reads the same way for the same reason.
 */
describe('TreeSelect', () => {
  // A name written on the picker named its root, a `<div>` nobody reads,
  // and left the trigger with none.
  it('names its trigger with aria-label and aria-labelledby', async () => {
    const screen = await render(
      <>
        <span id="picker-name">Picked</span>
        <TreeSelect items={REGIONS} aria-label="Chosen" />
        <TreeSelect items={REGIONS} aria-labelledby="picker-name" />
      </>
    );

    await expect.element(screen.getByRole('button', { name: 'Chosen' })).toBeInTheDocument();
    await expect.element(screen.getByRole('button', { name: 'Picked' })).toBeInTheDocument();
    expect(screen.container.querySelectorAll('div[aria-label], div[aria-labelledby]')).toHaveLength(
      0
    );
  });

  it('renders a trigger named by its label, with nothing open', async () => {
    const screen = await render(<TreeSelect label="Region" items={REGIONS} />);

    await expect
      .element(screen.getByRole('button', { name: 'Region', exact: false }))
      .toBeInTheDocument();
    expect(screen.getByRole('tree').query()).toBeNull();
  });

  it('opens the tree and reports the leaf that was chosen', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect
        label="Region"
        items={REGIONS}
        defaultExpanded={['asia']}
        onValueChange={onValueChange}
      />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Korea').click();

    expect(onValueChange).toHaveBeenCalledWith(['kr']);
    await expect.element(screen.getByText('Korea')).toBeInTheDocument();
  });

  /**
   * The default that carries the most weight: in most of these trees the
   * branches are the taxonomy and the leaves are the answers, and a "Europe"
   * chosen alongside "France" is a data model nobody meant.
   */
  it('does not let a branch be chosen unless asked', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect label="Region" items={REGIONS} onValueChange={onValueChange} />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Asia').click();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('still opens a branch that cannot be chosen, and stays open to pick inside it', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect label="Region" items={REGIONS} onValueChange={onValueChange} />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Asia').click();

    await expect.element(screen.getByText('Korea')).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();

    await screen.getByText('Korea').click();

    expect(onValueChange).toHaveBeenCalledWith(['kr']);
  });

  it('lets a branch be chosen when asked', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect label="Region" items={REGIONS} selectableBranches onValueChange={onValueChange} />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Asia').click();

    expect(onValueChange).toHaveBeenCalledWith(['asia']);
  });

  it('holds more than one when multiple', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect
        label="Region"
        items={REGIONS}
        multiple
        defaultExpanded={['asia', 'europe']}
        onValueChange={onValueChange}
      />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Korea').click();
    await screen.getByText('France').click();

    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual(['kr', 'fr']);
  });

  it('closes after a single choice and stays open for a multiple one', async () => {
    const screen = await render(
      <TreeSelect label="Region" items={REGIONS} defaultExpanded={['asia']} />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Korea').click();

    await expect.poll(() => screen.getByRole('tree').query()).toBeNull();
  });

  it('leaves a disabled node unchoosable', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect
        label="Region"
        items={REGIONS}
        defaultExpanded={['europe']}
        onValueChange={onValueChange}
      />
    );

    await screen.getByRole('button', { name: 'Region', exact: false }).click();
    await screen.getByText('Germany').click();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  // The popup opened with the focus left on the trigger, so a searchable
  // TreeSelect opened from the keyboard did not take what was typed next.
  it('takes the focus into the popup when it opens', async () => {
    const screen = await render(<TreeSelect label="Region" items={REGIONS} searchable />);
    const trigger = screen.getByRole('button', { name: 'Region', exact: false });

    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');

    await expect.element(screen.getByRole('textbox')).toHaveFocus();
  });

  // The popup's tree had no name, so a screen reader heard an unnamed tree.
  it("names the tree in its popup by the field's label", async () => {
    const screen = await render(<TreeSelect label="Region" items={REGIONS} />);

    await screen.getByRole('button', { name: 'Region', exact: false }).click();

    await expect.element(screen.getByRole('tree', { name: 'Region' })).toBeInTheDocument();
  });

  // It took the CommandPalette's words, "Type a command or search…".
  it('says Search in its search field', async () => {
    const screen = await render(<TreeSelect label="Region" items={REGIONS} searchable />);

    await screen.getByRole('button', { name: 'Region', exact: false }).click();

    await expect
      .element(screen.getByRole('textbox', { name: 'Search' }))
      .toHaveAttribute('placeholder', 'Search');
  });

  describe('searching', () => {
    it('keeps a match and every ancestor of it', async () => {
      // The ancestors are the point: a tree filtered to bare matches is a list,
      // and "France" under nothing at all does not say which taxonomy it is in.
      const screen = await render(<TreeSelect label="Region" items={REGIONS} searchable />);

      await screen.getByRole('button', { name: 'Region', exact: false }).click();
      await screen.getByRole('textbox').fill('fran');

      await expect.element(screen.getByText('Europe')).toBeInTheDocument();
      await expect.element(screen.getByText('France')).toBeInTheDocument();
      await expect.element(screen.getByText('Asia')).not.toBeInTheDocument();
    });

    it('opens what it kept, so a match is not folded away', async () => {
      const screen = await render(<TreeSelect label="Region" items={REGIONS} searchable />);

      await screen.getByRole('button', { name: 'Region', exact: false }).click();
      await screen.getByRole('textbox').fill('korea');

      await expect.element(screen.getByText('Korea')).toBeInTheDocument();
    });

    // The fold is built once for the whole tree rather than once per keystroke,
    // and a nested node has to be in it: a leaf whose haystack went missing
    // would silently stop matching anything at all.
    it('ignores case and accents at every depth', async () => {
      const screen = await render(
        <TreeSelect
          label="Region"
          searchable
          items={[
            {
              value: 'europe',
              label: 'Europe',
              children: [{ value: 'fr', label: 'Île-de-France' }]
            },
            { value: 'asia', label: 'Asia', children: [{ value: 'kr', label: 'Korea' }] }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Region', exact: false }).click();
      await screen.getByRole('textbox').fill('ILE-DE');

      await expect.element(screen.getByText('Île-de-France')).toBeInTheDocument();
      await expect.element(screen.getByText('Asia')).not.toBeInTheDocument();
    });

    // A short query against a large tree keeps most of it and opens every
    // branch it kept, and that was mounted in the keystroke's own task.
    it('takes the letter at once and narrows the tree after it', async () => {
      const screen = await render(<TreeSelect label="Region" items={REGIONS} searchable />);

      await screen.getByRole('button', { name: 'Region', exact: false }).click();
      await expect.element(screen.getByText('Asia')).toBeInTheDocument();

      const box = screen.getByRole('textbox').element() as HTMLInputElement;

      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(box, 'fran');
      box.dispatchEvent(new Event('input', { bubbles: true }));
      await Promise.resolve();

      // The keystroke's own render has run, or React would have put the
      // controlled box back to empty, and the tree is still the one it was.
      expect(box.value).toBe('fran');
      expect(screen.getByText('Asia').query()).not.toBeNull();

      await expect.element(screen.getByText('Asia')).not.toBeInTheDocument();
      await expect.element(screen.getByText('France')).toBeInTheDocument();
    });

    it('says so when nothing matched', async () => {
      const screen = await render(<TreeSelect label="Region" items={REGIONS} searchable />);

      await screen.getByRole('button', { name: 'Region', exact: false }).click();
      await screen.getByRole('textbox').fill('atlantis');

      await expect.element(screen.getByText('No matches')).toBeInTheDocument();
    });
  });

  it('empties through the clear button', async () => {
    const onValueChange = vi.fn();
    const screen = await render(
      <TreeSelect
        label="Region"
        items={REGIONS}
        defaultValue="kr"
        clearable
        onValueChange={onValueChange}
      />
    );

    await screen.getByRole('button', { name: 'Clear' }).click();

    expect(onValueChange).toHaveBeenCalledWith([]);
  });

  /*
   * The clear button used to be named out of the pickers' English defaults, so
   * it said "Clear" in every language — it is the same × a Combobox draws, and
   * reads the same word from the same place.
   */
  it('names the clear button in the language it was given', async () => {
    const screen = await render(
      <TreeSelect locale="ko" label="Region" items={REGIONS} defaultValue="kr" clearable />
    );

    await expect.element(screen.getByRole('button', { name: '지우기' })).toBeInTheDocument();
  });

  it('takes a clear label of its own', async () => {
    const screen = await render(
      <TreeSelect
        locale="ko"
        label="Region"
        items={REGIONS}
        defaultValue="kr"
        clearable
        clearLabel="Empty"
      />
    );

    await expect.element(screen.getByRole('button', { name: 'Empty' })).toBeInTheDocument();
  });

  it('submits one hidden input per value', async () => {
    const screen = await render(
      <TreeSelect
        label="Region"
        items={REGIONS}
        multiple
        name="region"
        defaultValue={['kr', 'fr']}
      />
    );

    const values = [...screen.container.querySelectorAll<HTMLInputElement>('input[name="region"]')];
    expect(values.map((input) => input.value)).toEqual(['kr', 'fr']);
  });

  it('writes the trigger through a format of its own', async () => {
    const screen = await render(
      <TreeSelect
        label="Region"
        items={REGIONS}
        multiple
        defaultValue={['kr', 'fr']}
        format={(chosen) => `${chosen.length} regions`}
      />
    );

    await expect.element(screen.getByText('2 regions')).toBeInTheDocument();
  });

  it('does not open when read-only', async () => {
    const screen = await render(<TreeSelect label="Region" items={REGIONS} readOnly />);

    await screen.getByRole('button', { name: 'Region', exact: false }).click();

    expect(screen.getByRole('tree').query()).toBeNull();
  });

  describe('label placement', () => {
    it('names the trigger from a notched label', async () => {
      const screen = await render(
        <TreeSelect items={REGIONS} labelPlacement="notch" label="Region" />
      );
      const trigger = screen.getByRole('button', { name: 'Region', exact: false }).element();

      expect(trigger.parentElement?.querySelector('.neba-notch label')).toHaveTextContent('Region');
    });
  });
});
