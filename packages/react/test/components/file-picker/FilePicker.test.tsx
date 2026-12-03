import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { FilePicker } from 'neba';
import { ko, registerMessages } from 'neba/locales';

registerMessages('ko', ko);

function file(name: string, type = 'text/plain', size = 10) {
  return new File(['x'.repeat(size)], name, { type });
}

/**
 * Drops a batch of files on the zone.
 *
 * A real `DataTransfer` rather than a stub, because that is what the component
 * reads — and building one is the only way to exercise the path a dropped file
 * takes, which is the path `accept` is never checked on by the browser.
 */
async function drop(target: Element, files: File[]) {
  const transfer = new DataTransfer();
  files.forEach((item) => transfer.items.add(item));

  target.dispatchEvent(
    new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer })
  );
  target.dispatchEvent(
    new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
  );

  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('FilePicker', () => {
  describe('rendering', () => {
    it('renders a button that opens the file dialog', async () => {
      const screen = await render(<FilePicker />);

      await expect
        .element(screen.getByRole('button', { name: /Drop files here/ }))
        .toBeInTheDocument();
    });

    it('renders its own copy when it is given some', async () => {
      const screen = await render(<FilePicker title="Drop a CSV" hint="Up to 5 MB" />);

      await expect.element(screen.getByRole('button', { name: /Drop a CSV/ })).toBeInTheDocument();
      await expect.element(screen.getByText('Up to 5 MB')).toBeInTheDocument();
    });

    it('renders the label, the description and the error', async () => {
      const screen = await render(<FilePicker label="Attachments" description="PDF or PNG." />);

      await expect.element(screen.getByText('Attachments')).toBeInTheDocument();
      await expect.element(screen.getByText('PDF or PNG.')).toBeInTheDocument();

      await screen.rerender(<FilePicker label="Attachments" error="Pick at least one." />);

      await expect.element(screen.getByText('Pick at least one.')).toBeInTheDocument();
    });

    it('names the box by its label and what the box says', async () => {
      const screen = await render(
        <>
          <FilePicker label="Resume" title="Drop a PDF" />
          <FilePicker label="Cover letter" title="Drop a PDF" />
        </>
      );

      await expect
        .element(screen.getByRole('button', { name: 'Resume Drop a PDF' }))
        .toBeInTheDocument();
      await expect
        .element(screen.getByRole('button', { name: 'Cover letter Drop a PDF' }))
        .toBeInTheDocument();
    });

    it('says its own words in the language it was given', async () => {
      const screen = await render(
        <FilePicker locale="ko" defaultValue={[file('notes.txt')]} label="첨부" />
      );

      await expect
        .element(screen.getByText('파일을 여기에 놓거나 클릭해 찾아보세요'))
        .toBeInTheDocument();
      await expect
        .element(screen.getByRole('button', { name: 'notes.txt 삭제' }))
        .toBeInTheDocument();
    });

    // A `<label>` written elsewhere points at the control, not at the box
    // around it.
    it('puts its id on the zone button rather than the root', async () => {
      const screen = await render(
        <>
          <label htmlFor="resume">Resume</label>
          <FilePicker id="resume" data-testid="picker" />
        </>
      );

      await expect
        .element(screen.getByRole('button', { name: 'Resume', exact: false }))
        .toHaveAttribute('id', 'resume');
      expect(screen.getByTestId('picker').element()).not.toHaveAttribute('id');
    });

    it('carries accept and multiple onto the real input', async () => {
      const screen = await render(<FilePicker accept="image/*" multiple />);
      const input = screen.container.querySelector('input[type="file"]') as HTMLInputElement;

      expect(input).toHaveAttribute('accept', 'image/*');
      expect(input.multiple).toBe(true);
    });

    it('reflects a changed title on re-render', async () => {
      const screen = await render(<FilePicker title="Before" />);

      await screen.rerender(<FilePicker title="After" />);

      await expect.element(screen.getByRole('button', { name: 'After' })).toBeInTheDocument();
      expect(screen.getByText('Before').query()).toBeNull();
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(<FilePicker className="my-own-class" />);

      expect(screen.container.querySelector('.my-own-class')).not.toBeNull();
    });
  });

  describe('the files it holds', () => {
    it('lists the files it is given', async () => {
      const screen = await render(<FilePicker multiple defaultValue={[file('notes.txt')]} />);

      await expect.element(screen.getByText('notes.txt')).toBeInTheDocument();
    });

    it('shows each file with its size', async () => {
      const screen = await render(
        <FilePicker defaultValue={[file('notes.txt', 'text/plain', 2500)]} />
      );

      await expect.element(screen.getByText('2.5 kB')).toBeInTheDocument();
    });

    it('hides the list when told to', async () => {
      const screen = await render(
        <FilePicker showList={false} defaultValue={[file('notes.txt')]} />
      );

      expect(screen.getByText('notes.txt').query()).toBeNull();
    });

    it('removes a file when its remove button is pressed', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(
        <FilePicker defaultValue={[file('notes.txt')]} onFilesChange={onFilesChange} />
      );

      await screen.getByRole('button', { name: 'Remove notes.txt' }).click();

      expect(onFilesChange).toHaveBeenCalledWith([]);
      expect(screen.getByText('notes.txt').query()).toBeNull();
    });

    it('keeps the keyboard focus in the list as files are removed', async () => {
      const screen = await render(
        <FilePicker multiple defaultValue={[file('a.txt'), file('b.txt'), file('c.txt')]} />
      );

      screen.getByRole('button', { name: 'Remove b.txt' }).element().focus();
      await userEvent.keyboard('{Enter}');
      // The next file moved into the place of the one removed.
      await expect.element(screen.getByRole('button', { name: 'Remove c.txt' })).toHaveFocus();

      await userEvent.keyboard('{Enter}');
      // The last one gone, the one before it.
      await expect.element(screen.getByRole('button', { name: 'Remove a.txt' })).toHaveFocus();

      await userEvent.keyboard('{Enter}');
      // Nothing left, the zone that adds files.
      await expect.element(screen.getByRole('button', { name: /Drop files here/ })).toHaveFocus();
    });

    it('follows a controlled value', async () => {
      const screen = await render(<FilePicker value={[file('a.txt')]} />);

      await expect.element(screen.getByText('a.txt')).toBeInTheDocument();

      await screen.rerender(<FilePicker value={[file('b.txt')]} />);

      await expect.element(screen.getByText('b.txt')).toBeInTheDocument();
      expect(screen.getByText('a.txt').query()).toBeNull();
    });
  });

  describe('dropping', () => {
    it('takes a dropped file', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(<FilePicker onFilesChange={onFilesChange} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('notes.txt')
      ]);

      expect(onFilesChange).toHaveBeenCalledTimes(1);
      await expect.element(screen.getByText('notes.txt')).toBeInTheDocument();
    });

    // The listeners wrapped only the box and the hidden input, so a file
    // dropped on the list under it was opened by the browser instead.
    it('takes a file dropped on its list', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(
        <FilePicker multiple defaultValue={[file('notes.txt')]} onFilesChange={onFilesChange} />
      );

      await drop(screen.getByText('notes.txt').element(), [file('todo.txt')]);

      expect(onFilesChange).toHaveBeenCalledTimes(1);
      await expect.element(screen.getByText('todo.txt')).toBeInTheDocument();
    });

    // A folder arrives in `dataTransfer.files` as a zero-byte `File` with no
    // type and nothing on it that says what it is. Added silently, it goes into
    // the list looking like a file and the upload that follows sends nothing.
    it('leaves a dropped folder out', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(<FilePicker multiple onFilesChange={onFilesChange} />);
      const target = screen.getByRole('button', { name: /Drop files here/ }).element();

      const transfer = new DataTransfer();
      transfer.items.add(file('notes.txt'));
      transfer.items.add(new File([], 'photos', { type: '' }));

      // Stubbed on the prototype rather than on an item: a synthetic
      // `DataTransfer` has no filesystem behind it, so the real method answers
      // `null` for everything, and the indexed accessor hands back a fresh
      // wrapper on every read.
      const real = Object.getOwnPropertyDescriptor(DataTransferItem.prototype, 'webkitGetAsEntry');

      Object.defineProperty(DataTransferItem.prototype, 'webkitGetAsEntry', {
        configurable: true,
        value(this: DataTransferItem) {
          const isFile = this.getAsFile()?.name !== 'photos';

          return { isFile, isDirectory: !isFile };
        }
      });

      try {
        target.dispatchEvent(
          new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
      } finally {
        if (real) Object.defineProperty(DataTransferItem.prototype, 'webkitGetAsEntry', real);
      }

      expect(onFilesChange).toHaveBeenCalledWith([expect.objectContaining({ name: 'notes.txt' })]);
      expect(screen.getByText('photos').query()).toBeNull();
    });

    // Escape cancels a drag and a drop outside the window ends it somewhere the
    // zone never hears about. Neither fires a `dragleave` here, so without this
    // the box keeps its lit edge until the next drag happens to balance it.
    it('puts the edge out when a drag is abandoned rather than dropped', async () => {
      const screen = await render(<FilePicker />);
      const target = screen.getByRole('button', { name: /Drop files here/ }).element();
      const transfer = new DataTransfer();
      transfer.items.add(file('notes.txt'));

      target.dispatchEvent(
        new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer })
      );

      await vi.waitFor(() => expect(target.className).toContain('[border-color:var(--n-ring)]'));

      document.dispatchEvent(new DragEvent('dragend', { bubbles: true }));

      await vi.waitFor(() =>
        expect(target.className).not.toContain('[border-color:var(--n-ring)]')
      );
    });

    it('replaces rather than appends when it holds one file at a time', async () => {
      const screen = await render(<FilePicker defaultValue={[file('first.txt')]} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('second.txt')
      ]);

      await expect.element(screen.getByText('second.txt')).toBeInTheDocument();
      expect(screen.getByText('first.txt').query()).toBeNull();
    });

    it('appends when it takes more than one', async () => {
      const screen = await render(<FilePicker multiple defaultValue={[file('first.txt')]} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('second.txt')
      ]);

      await expect.element(screen.getByText('first.txt')).toBeInTheDocument();
      await expect.element(screen.getByText('second.txt')).toBeInTheDocument();
    });

    it('ignores a drop while it is disabled', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(<FilePicker disabled onFilesChange={onFilesChange} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('notes.txt')
      ]);

      expect(onFilesChange).not.toHaveBeenCalled();
    });

    it('ignores a drop while it is read-only', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(<FilePicker readOnly onFilesChange={onFilesChange} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('notes.txt')
      ]);

      expect(onFilesChange).not.toHaveBeenCalled();
    });
  });

  describe('what it turns away', () => {
    // The browser applies `accept` to its own dialog and to nothing else, so a
    // dropped file has never been checked against it.
    it('rejects a dropped file the accept string does not match', async () => {
      const onReject = vi.fn();
      const onFilesChange = vi.fn();
      const screen = await render(
        <FilePicker accept="image/*" onReject={onReject} onFilesChange={onFilesChange} />
      );

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('notes.txt', 'text/plain')
      ]);

      expect(onFilesChange).not.toHaveBeenCalled();
      expect(onReject).toHaveBeenCalledWith([expect.objectContaining({ reason: 'type' })]);
    });

    it('matches an accept entry written as an extension', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(<FilePicker accept=".txt" onFilesChange={onFilesChange} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('notes.txt', '')
      ]);

      expect(onFilesChange).toHaveBeenCalledTimes(1);
    });

    it('matches an accept entry written as a wildcard type', async () => {
      const onFilesChange = vi.fn();
      const screen = await render(<FilePicker accept="image/*" onFilesChange={onFilesChange} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('cat.png', 'image/png')
      ]);

      expect(onFilesChange).toHaveBeenCalledTimes(1);
    });

    it('rejects a file over maxSize', async () => {
      const onReject = vi.fn();
      const screen = await render(<FilePicker maxSize={5} onReject={onReject} />);

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('big.txt', 'text/plain', 50)
      ]);

      expect(onReject).toHaveBeenCalledWith([expect.objectContaining({ reason: 'size' })]);
    });

    // `maxFiles` means "you may end up with this many", not "you may drop this
    // many", so it is checked against what is already held.
    it('rejects the files past maxFiles, counting what it already holds', async () => {
      const onReject = vi.fn();
      const screen = await render(
        <FilePicker multiple maxFiles={2} defaultValue={[file('one.txt')]} onReject={onReject} />
      );

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('two.txt'),
        file('three.txt')
      ]);

      await expect.element(screen.getByText('two.txt')).toBeInTheDocument();
      expect(screen.getByText('three.txt').query()).toBeNull();
      expect(onReject).toHaveBeenCalledWith([expect.objectContaining({ reason: 'count' })]);
    });
  });

  // The hidden input held only the last batch from the browser dialog: a
  // dropped file was never submitted, a removed one still was, and a read-only
  // picker disabled the input and submitted nothing.
  describe('in a form', () => {
    const submitted = (form: HTMLFormElement) =>
      new FormData(form).getAll('attachments').map((entry) => (entry as File).name);

    it('submits the files it was given by a drop', async () => {
      const screen = await render(
        <form data-testid="form">
          <FilePicker name="attachments" multiple />
        </form>
      );

      await drop(screen.getByRole('button', { name: /Drop files here/ }).element(), [
        file('a.txt'),
        file('b.txt')
      ]);

      const form = screen.getByTestId('form').element() as HTMLFormElement;

      await expect.poll(() => submitted(form)).toEqual(['a.txt', 'b.txt']);
    });

    it('stops submitting a file taken out of the list', async () => {
      const screen = await render(
        <form data-testid="form">
          <FilePicker name="attachments" multiple defaultValue={[file('a.txt'), file('b.txt')]} />
        </form>
      );
      const form = screen.getByTestId('form').element() as HTMLFormElement;

      await expect.poll(() => submitted(form)).toEqual(['a.txt', 'b.txt']);

      await screen.getByRole('button', { name: 'Remove a.txt' }).click();

      await expect.poll(() => submitted(form)).toEqual(['b.txt']);
    });

    it('still submits what it holds while read-only', async () => {
      const screen = await render(
        <form data-testid="form">
          <FilePicker name="attachments" readOnly defaultValue={[file('a.txt')]} />
        </form>
      );
      const form = screen.getByTestId('form').element() as HTMLFormElement;

      expect(form.querySelector('input[type="file"]')).not.toBeDisabled();
      await expect.poll(() => submitted(form)).toEqual(['a.txt']);
    });
  });

  describe('inert states', () => {
    it('disables the browse button and the input', async () => {
      const screen = await render(<FilePicker disabled />);
      const input = screen.container.querySelector('input[type="file"]') as HTMLInputElement;

      await expect.element(screen.getByRole('button', { name: /Drop files here/ })).toBeDisabled();
      expect(input.disabled).toBe(true);
    });

    // The glyph kept its colour family on a greyed box.
    it('greys its glyph while disabled', async () => {
      const screen = await render(<FilePicker disabled />);
      const zone = screen.getByRole('button', { name: /Drop files here/ }).element();

      expect(zone.querySelector('svg')!.parentElement).toHaveClass('text-(--neba-disabled-fg)');
    });

    it('drops the remove buttons when read-only', async () => {
      const screen = await render(<FilePicker readOnly defaultValue={[file('notes.txt')]} />);

      await expect.element(screen.getByText('notes.txt')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove notes.txt' }).query()).toBeNull();
    });
  });

  describe('style props', () => {
    it('re-points the colour family at danger when invalid', async () => {
      const screen = await render(<FilePicker error="Pick one." className="probe" />);
      const element = screen.container.querySelector('.probe') as HTMLElement;

      expect(element.style.getPropertyValue('--n-line')).toBe('var(--neba-danger-line)');
    });

    it('maps elevation onto the token slots', async () => {
      const screen = await render(<FilePicker elevation={2} className="probe" />);
      const element = screen.container.querySelector('.probe') as HTMLElement;

      expect(element.style.getPropertyValue('--n-elev')).toBe('var(--neba-shadow-2)');
    });

    // A dropzone that grows or lifts under the pointer moves the target while
    // the reader is aiming at it.
    it('never applies a transform', async () => {
      const screen = await render(<FilePicker defaultValue={[file('notes.txt')]} error="Nope." />);

      expect(screen.container.innerHTML).not.toContain('translate');
    });
  });

  describe('forwarded props', () => {
    it('passes an unknown prop to the root', async () => {
      const screen = await render(<FilePicker data-analytics="upload" />);

      expect(screen.container.querySelector('[data-analytics="upload"]')).not.toBeNull();
    });
  });
});
