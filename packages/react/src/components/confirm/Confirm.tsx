'use client';

import { DefaultsContext } from '../../internal/defaults.js';
import * as React from 'react';
import { Button } from '../button/Button.js';
import { Dialog } from '../dialog/Dialog.js';
import { confirmMessages, useMessages } from '../../internal/i18n.js';
import type { NebaColor, NebaSize } from '../../types.js';

/** What a confirm asks, and how it is dressed. */
export interface ConfirmOptions {
  /** The question. The dialog's heading, and what a screen reader announces. */
  title?: React.ReactNode;
  /** What answering costs — the consequence, not a restatement of the title. */
  description?: React.ReactNode;
  /** Overrides the confirming button's label. Defaults to the locale's word. */
  confirmLabel?: React.ReactNode;
  /** Overrides the cancelling button's label. */
  cancelLabel?: React.ReactNode;
  /**
   * The colour family. `danger` for anything that destroys something, which is
   * what most confirms are for.
   */
  color?: NebaColor;
  size?: NebaSize;
  /**
   * Drops the cancelling button, leaving one way out.
   *
   * For telling rather than asking — a result the reader has to acknowledge.
   * It still resolves, always `true`, so the same `await` works either way.
   * @default false
   */
  alert?: boolean;
  /**
   * Whether Escape and a click on the backdrop answer *no*.
   *
   * Off makes a question the reader has to answer with a button. Use it for the
   * ones where an accidental dismissal is the expensive answer, and almost
   * never otherwise: a modal with no way out is the thing people report.
   * @default true
   */
  dismissible?: boolean;
  /** BCP 47 tag deciding the two default labels. Defaults to the provider's. */
  locale?: string;
  /** How wide the sheet is, passed to Dialog. */
  width?: number | string;
}

/** Asks, and resolves to what the reader answered. */
export type ConfirmFunction = (options: ConfirmOptions | string) => Promise<boolean>;

const ConfirmContext = React.createContext<ConfirmFunction | null>(null);

export interface ConfirmProviderProps {
  children?: React.ReactNode;
  /**
   * Defaults for every confirm raised under it — any of a confirm's own
   * options, the labels of its buttons as much as its colour. Each call can
   * override them.
   */
  defaults?: ConfirmOptions;
}

/** One pending question: what to ask, and the promise waiting on the answer. */
interface Pending {
  /** Which question this is, so each one is a sheet of its own. */
  id: number;
  options: ConfirmOptions;
  settle: (answer: boolean) => void;
}

/**
 * Hosts the one dialog every `useConfirm` under it raises.
 *
 * A provider for `ToastProvider`'s reason: what a caller has at the moment a
 * confirmation is warranted is a click handler, not a place in the tree, and
 * `<Dialog open={…}>` with a piece of state per question is the shape this
 * exists to avoid — the state is always the same three fields, and it is always
 * written again.
 *
 * **Questions queue.** Two raised at once are two questions somebody meant to
 * ask, and resolving the older one `false` to make room would be reporting an
 * answer the reader never gave — which reads, at the call site, as "they said
 * no". So the second waits for the first, and while the provider is mounted no
 * promise is settled by anything but a person. Unmounting it answers whatever
 * is still waiting `false`, since nobody is left to ask.
 */
export function ConfirmProvider({ children, defaults }: ConfirmProviderProps) {
  const [queue, setQueue] = React.useState<Pending[]>([]);
  // What held the focus when the first of a run of questions was asked, and so
  // where it goes back to once the last is answered. A confirm has no trigger of
  // its own to return to, and what Base UI remembers is whatever held the focus
  // when the sheet opened — which, with a button inside it taking the focus as
  // it mounts, could be that button.
  const opener = React.useRef<HTMLElement | null>(null);
  const cancelRef = React.useRef<HTMLButtonElement | null>(null);
  const confirmRef = React.useRef<HTMLButtonElement | null>(null);
  // The question on the sheet, which is *not* the same as the head of the
  // queue: Base UI keeps a dialog mounted while its exit transition runs, and
  // reading the queue directly would empty the heading and the description out
  // from under the fade. So the sheet keeps the last thing it was asked.
  const [shown, setShown] = React.useState<ConfirmOptions | undefined>(undefined);
  /*
   * And which question that was, as the sheet's `key`. A queued question that
   * took over the open sheet was not an open at all: `initialFocus` never ran
   * again, so a `danger` question after a plain one came up with the focus on
   * the destructive button, and nothing announced the new title. A key per
   * question makes each one a real open. It stays on the last question once the
   * queue is empty, so the closing sheet is the same one and fades out.
   */
  const [shownId, setShownId] = React.useState(0);
  const nextId = React.useRef(0);

  /*
   * Every question still waiting, and whether the provider is gone.
   *
   * The queue is state, and state goes with the provider: a route that
   * unmounted it with a question on the sheet, or in line behind one, left
   * every `await confirm(…)` under it waiting for ever, holding whatever its
   * closure held. They are answered `false` when the provider unmounts, which
   * is the one answer nobody gave that is still safe to act on, and a
   * `confirm` called after that answers `false` at once.
   *
   * After a microtask rather than in the cleanup itself, because StrictMode
   * runs the cleanup and the setup again in one go while developing, and a
   * question a child asked as it mounted would otherwise be answered `false`
   * by a provider that never went anywhere.
   */
  const waiting = React.useRef(new Set<(answer: boolean) => void>());
  const mounted = React.useRef(false);
  const gone = React.useRef(false);

  React.useEffect(() => {
    const settlers = waiting.current;

    mounted.current = true;
    gone.current = false;

    return () => {
      mounted.current = false;

      queueMicrotask(() => {
        if (mounted.current) {
          return;
        }
        gone.current = true;
        for (const settle of settlers) {
          settle(false);
        }
        settlers.clear();
        // A provider that is gone has no queue left to empty. One that an
        // `<Activity>` only hid keeps its state, and must not come back asking
        // questions that have been answered.
        setQueue([]);
      });
    };
  }, []);

  const current = queue[0];

  // Adjusted during render rather than in an effect: an effect would show the
  // sheet one committed frame late, and the frame in between is a dialog with
  // no words in it. React re-runs this component before touching the DOM, so
  // nothing is painted twice.
  //
  // By id and not by its options: a caller that asks the same question twice
  // passes the same object twice, and the second was neither drawn afresh nor
  // given the focus.
  if (current && current.id !== shownId) {
    setShown(current.options);
    setShownId(current.id);
  }

  const confirm = React.useCallback<ConfirmFunction>(
    (options) =>
      new Promise<boolean>((resolve) => {
        if (gone.current) {
          resolve(false);
          return;
        }

        waiting.current.add(resolve);

        if (!opener.current) {
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }

        nextId.current += 1;
        const id = nextId.current;

        setQueue((queued) => [
          ...queued,
          {
            id,
            options: typeof options === 'string' ? { title: options } : options,
            settle: resolve
          }
        ]);
      }),
    []
  );

  const answer = (value: boolean) => {
    if (!current) {
      return;
    }
    waiting.current.delete(current.settle);
    current.settle(value);
    setQueue((queued) => queued.slice(1));
  };

  const merged: ConfirmOptions = { ...defaults, ...shown };
  // The provider's locale under the confirm's own, so a Korean product asks in
  // Korean without every call to `confirm` saying so.
  const provided = React.useContext(DefaultsContext);
  const messages = useMessages(confirmMessages, merged.locale ?? provided?.locale);
  // A destructive question opens on the answer that destroys nothing, so a
  // reader who pressed Enter once to ask is not one more Enter from the loss.
  const cautious = merged.color === 'danger' && !merged.alert;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      <Dialog
        key={shownId}
        open={current !== undefined}
        onOpenChange={(next) => {
          // Escape and the backdrop are the cancelling button by another route,
          // so they answer the same way rather than leaving a promise pending.
          // An alert has no cancelling button: dismissing it is acknowledging
          // it, and answering `false` sent the caller down a branch that was
          // never offered.
          if (!next) {
            answer(merged.alert === true);
          }
        }}
        size={merged.size ?? 'sm'}
        color={merged.color ?? 'primary'}
        width={merged.width}
        title={merged.title}
        description={merged.description}
        dismissible={merged.dismissible ?? true}
        showClose={false}
        // A question the reader has to answer before anything else happens,
        // which is what an alert dialog is — and what a screen reader announces
        // with more urgency than a dialog.
        role="alertdialog"
        initialFocus={cautious ? cancelRef : confirmRef}
        finalFocus={() => {
          const target = opener.current;
          // Forgotten only after the last question. A sheet the next question
          // replaced asks too, from its own last render, where the queue still
          // held what it was answering.
          if (queue.length === 0) {
            opener.current = null;
          }
          return target?.isConnected ? target : true;
        }}
        actions={
          <>
            {merged.alert ? null : (
              <Button
                ref={cancelRef}
                variant="text"
                color="secondary"
                onClick={() => answer(false)}
              >
                {merged.cancelLabel ?? messages.cancel}
              </Button>
            )}
            <Button
              ref={confirmRef}
              variant="solid"
              color={merged.color ?? 'primary'}
              onClick={() => answer(true)}
            >
              {merged.confirmLabel ?? messages.confirm}
            </Button>
          </>
        }
      />
    </ConfirmContext.Provider>
  );
}

/**
 * Asks a question and waits for the answer.
 *
 * ```tsx
 * const confirm = useConfirm();
 *
 * if (await confirm({ title: 'Delete the project?', color: 'danger' })) {
 *   remove();
 * }
 * ```
 *
 * A promise rather than an `onConfirm` callback, because the code that asks is
 * the code that acts: a callback splits one decision across two functions and
 * leaves the caller to carry whatever it was about to do into the second.
 *
 * Cancelling, Escape and a click on the backdrop all resolve `false`, and so
 * does the `ConfirmProvider` unmounting before the question is answered. It
 * never rejects — a question that was answered "no" is an answer, not a
 * failure, and a promise that throws for it turns every call site into a `try`.
 */
export function useConfirm(): ConfirmFunction {
  const confirm = React.useContext(ConfirmContext);

  if (!confirm) {
    throw new Error('neba: useConfirm() needs a <ConfirmProvider> above it.');
  }

  return confirm;
}
