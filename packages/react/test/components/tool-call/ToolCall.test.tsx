import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render } from 'vitest-browser-react';
import { NebaProvider, ToolCall } from 'neba';

describe('ToolCall', () => {
  describe('rendering', () => {
    it('draws the name it was given', async () => {
      const screen = await render(<ToolCall name="search_docs" />);

      await expect.element(screen.getByText('search_docs')).toBeInTheDocument();
    });

    it('says the status in words as well as in a shape', async () => {
      const screen = await render(<ToolCall name="search_docs" status="running" />);

      await expect.element(screen.getByText('Running')).toBeInTheDocument();
    });

    it('marks the root with its status', async () => {
      const screen = await render(<ToolCall name="search_docs" status="success" result="4 hits" />);

      await expect
        .element(screen.getByRole('button', { name: 'search_docs', exact: false }))
        .toBeInTheDocument();
      expect(document.querySelector('[data-status="success"]')).not.toBeNull();
    });

    it('keeps caller-supplied class names alongside its own', async () => {
      const screen = await render(<ToolCall name="run" className="my-own-class" />);

      expect(screen.getByText('run').element().closest('.my-own-class')).not.toBeNull();
    });

    it('follows a status that changes on re-render', async () => {
      const screen = await render(<ToolCall name="run" status="pending" />);

      await screen.rerender(<ToolCall name="run" status="success" />);

      await expect.element(screen.getByText('Finished')).toBeInTheDocument();
    });
  });

  describe('the panel', () => {
    it('is not a disclosure at all when there is nothing to disclose', async () => {
      const screen = await render(<ToolCall name="ping" status="success" />);

      expect(screen.getByRole('button').query()).toBeNull();
    });

    it('stays closed until the header is pressed', async () => {
      const screen = await render(
        <ToolCall name="search_docs" status="success" args="{ q: 'acrylic' }" result="4 hits" />
      );
      const header = screen.getByRole('button', { name: 'search_docs', exact: false });

      await expect.element(header).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText('4 hits').element().closest('[hidden]')).not.toBeNull();

      await header.click();

      await expect.element(header).toHaveAttribute('aria-expanded', 'true');
      await expect.element(screen.getByText('4 hits')).toBeVisible();
      await expect.element(screen.getByText("{ q: 'acrylic' }")).toBeVisible();
    });

    it('closes again when the header is pressed a second time', async () => {
      const screen = await render(
        <ToolCall name="search_docs" status="success" result="4 hits" defaultOpen />
      );
      const header = screen.getByRole('button', { name: 'search_docs', exact: false });

      await header.click();

      await expect.element(header).toHaveAttribute('aria-expanded', 'false');
      await expect
        .poll(() => screen.getByText('4 hits').element().closest('[hidden]'))
        .not.toBeNull();
    });

    // In the markup, and so in a server render and a crawler's index, but
    // hidden until the browser's page search finds something in it.
    it('keeps a closed panel in the document, hidden until it is found', async () => {
      const screen = await render(<ToolCall name="search_docs" status="success" result="4 hits" />);

      expect(screen.getByText('4 hits').element().closest('[hidden]')).toHaveAttribute(
        'hidden',
        'until-found'
      );
      expect(
        renderToString(<ToolCall name="search_docs" status="success" result="4 hits" />)
      ).toContain('4 hits');
    });

    it('leaves a closed panel out of the document when it is not to be found', async () => {
      const screen = await render(
        <ToolCall name="search_docs" status="success" result="4 hits" hiddenUntilFound={false} />
      );

      await expect.element(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText('4 hits').query()).toBeNull();
    });

    it('shows the error in place of the result when the call failed', async () => {
      const screen = await render(
        <ToolCall
          name="search_docs"
          status="error"
          result="4 hits"
          error="Rate limit exceeded"
          defaultOpen
        />
      );

      await expect.element(screen.getByText('Rate limit exceeded')).toBeVisible();
      expect(screen.getByText('4 hits').query()).toBeNull();
    });

    // It sat under the heading "Result", which said the call had come back
    // with something.
    it('heads an error with the word a failed status is read as', async () => {
      const screen = await render(
        <ToolCall name="search_docs" status="error" error="Rate limit exceeded" defaultOpen />
      );
      const block = screen.getByText('Rate limit exceeded').element().parentElement!;

      expect(block.firstElementChild).toHaveTextContent('Failed');
      expect(screen.getByText('Result').query()).toBeNull();
    });

    it('keeps "Result" over a failed call that has no error of its own', async () => {
      const screen = await render(
        <ToolCall name="search_docs" status="error" result="HTTP 500" defaultOpen />
      );
      const block = screen.getByText('HTTP 500').element().parentElement!;

      expect(block.firstElementChild).toHaveTextContent('Result');
    });

    // A reader should not have to go looking for the reason something did not
    // work, which is the one case the component decides for itself.
    it('opens itself when a running call fails', async () => {
      const screen = await render(
        <ToolCall name="deploy" status="running" args="{ env: 'prod' }" />
      );

      await expect.element(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');

      await screen.rerender(
        <ToolCall name="deploy" status="error" args="{ env: 'prod' }" error="No such environment" />
      );

      await expect.element(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
      await expect.element(screen.getByText('No such environment')).toBeVisible();
    });

    it('leaves a controlled ToolCall where its caller put it', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <ToolCall
          name="deploy"
          status="running"
          args="{ env: 'prod' }"
          open={false}
          onOpenChange={onOpenChange}
        />
      );

      await screen.rerender(
        <ToolCall
          name="deploy"
          status="error"
          args="{ env: 'prod' }"
          error="No such environment"
          open={false}
          onOpenChange={onOpenChange}
        />
      );

      await expect.element(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText('No such environment').element().closest('[hidden]')).not.toBeNull();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('reports a press to its caller', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(
        <ToolCall name="deploy" result="done" onOpenChange={onOpenChange} />
      );

      await screen.getByRole('button', { name: 'deploy', exact: false }).click();

      expect(onOpenChange).toHaveBeenCalledWith(true);
    });
  });

  describe('duration', () => {
    it('writes a sub-second call in milliseconds', async () => {
      const screen = await render(<ToolCall name="ping" status="success" duration={340} />);

      await expect.element(screen.getByText('340ms')).toBeInTheDocument();
    });

    it('writes a longer one in seconds, to one decimal place', async () => {
      const screen = await render(<ToolCall name="build" status="success" duration={4200} />);

      await expect.element(screen.getByText('4.2s')).toBeInTheDocument();
    });

    it('drops the decimal place past ten seconds', async () => {
      const screen = await render(<ToolCall name="build" status="success" duration={247_300} />);

      await expect.element(screen.getByText('247s')).toBeInTheDocument();
    });

    it('says nothing at all when it has not been told one', async () => {
      const screen = await render(<ToolCall name="ping" status="success" />);

      expect(screen.getByText('340ms').query()).toBeNull();
    });
  });

  describe('locale', () => {
    it('says the status in the language it was given', async () => {
      const screen = await render(
        <ToolCall name="ping" status="running" labels={{ running: 'En cours' }} />
      );

      await expect.element(screen.getByText('En cours')).toBeInTheDocument();
    });

    // The status word followed `labels.error` and the heading over the error
    // did not.
    it('heads an error with the word it was given', async () => {
      const screen = await render(
        <ToolCall
          name="deploy"
          status="error"
          error="No such environment"
          labels={{ error: 'Échec' }}
          defaultOpen
        />
      );

      const body = screen.getByText('No such environment');

      await expect.element(body).toBeVisible();
      // The heading is the element before the error in its block; read by its
      // text rather than its rendered capitals.
      expect(body.element().previousElementSibling?.textContent).toBe('Échec');
    });

    it('takes the locale from a provider', async () => {
      const screen = await render(
        <NebaProvider defaults={{ locale: 'de-DE' }}>
          <ToolCall name="build" status="success" duration={4200} />
        </NebaProvider>
      );

      // Written by the browser's own `Intl` rather than spelled out: WebKit's
      // data writes a narrow German second "4,2s" and Chromium's "4,2 Sek.",
      // and either way the comma is what says the provider's locale arrived.
      const german = new Intl.NumberFormat('de-DE', {
        style: 'unit',
        unit: 'second',
        unitDisplay: 'narrow',
        maximumFractionDigits: 1
      }).format(4.2);

      expect(german).toContain('4,2');
      await expect.element(screen.getByText(german)).toBeInTheDocument();
    });
  });
});
