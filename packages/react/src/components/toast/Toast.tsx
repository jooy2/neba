'use client';

import * as React from 'react';
import { useLayoutEffectOnClient } from '../../internal/layout-effect.js';
import { Toast as BaseUIToast } from '@base-ui/react/toast';
import { boxPaddingClasses } from '../box/Box.js';
import { rolesFor } from '../alert/Alert.js';
import { actionMessages, toastMessages, useMessages } from '../../internal/i18n.js';
import { CloseIcon, severityIcon } from '../../internal/icons.js';
import {
  controlSlots,
  cx,
  focusRingClasses,
  hasContent,
  hitAreaClasses,
  iconClasses,
  inkWashClasses,
  metaTextClasses,
  popupFadeClasses,
  radiusClasses,
  sheetBodyClasses,
  sheetHeaderGapClasses,
  sheetSectionGapClasses,
  sheetTitleClasses,
  sheetTitleHeadingClasses,
  surfaceClasses
} from '../../internal/styles.js';
import type {
  NebaAlign,
  NebaColor,
  NebaSize,
  NebaSlots,
  NebaStyleProps,
  NebaVariant
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';

/**
 * Where the stack sits.
 *
 * Written as two words rather than as a `side` plus an `align` pair, because
 * they are not independent: a toast stack is always pinned to the top or the
 * bottom, never to a side, and offering `left`/`right` as a "side" would invite
 * a stack down the middle of the screen that nothing in the layout survives.
 * The second half is `NebaAlign`, the same word every other component uses.
 */
export type ToastPosition = `top-${NebaAlign}` | `bottom-${NebaAlign}`;

/**
 * The Neba style props a single toast can override, carried in Base UI's
 * per-toast `data`. Anything not set here falls back to the provider.
 */
export interface ToastData {
  color?: NebaColor;
  variant?: NebaVariant;
  icon?: React.ReactNode | false;
}

export interface ToastOptions extends ToastData {
  /**
   * Reusing an id updates that toast in place and restarts its timer, which is
   * what "uploading… / uploaded" wants: one toast that changed its mind, not two
   * stacked on each other.
   */
  id?: string;
  /** The headline. */
  title?: React.ReactNode;
  /** The detail under it. A toast with only this is a one-line toast. */
  description?: React.ReactNode;
  /**
   * How long before it dismisses itself, in milliseconds. `0` means it stays
   * until it is closed — which is the right answer for anything the reader has
   * to act on, because a toast that leaves before it is read said nothing.
   *
   * Left out, it is the provider's `timeout`, except on a toast with an
   * `actionLabel`, which stays until it is closed: an action that leaves on a
   * timer is one a slow reader or a screen reader user may never reach
   * (WCAG 2.2.1). A `timeout` given here still applies to it.
   */
  timeout?: number;
  /**
   * `high` interrupts a screen reader; `low` waits for a pause. An error is
   * worth interrupting for and a save confirmation is not.
   *
   * Left out, it follows the colour, as an Alert's role does: `warning` and
   * `danger` interrupt, and every other family waits.
   */
  priority?: 'low' | 'high';
  /**
   * The label of the action button. Passing it is what makes the button
   * appear, and keeps the toast up until it is closed unless it has a
   * `timeout` of its own.
   */
  actionLabel?: React.ReactNode;
  onAction?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Called when the toast closes, however it closed. */
  onClose?: () => void;
  /** Called once it has finished animating out and left the DOM. */
  onRemove?: () => void;
}

/**
 * The parts the toast stack draws.
 *
 * There is no `className` on the provider and there is deliberately no `root`
 * slot: a ToastProvider renders no element of its own — it wraps the app and
 * puts a portalled stack on the page — so there is nothing for a root class
 * name to land on. `viewport` is the strip the toasts are stacked in and
 * `toast` is one of them.
 */
export type ToastSlot = 'viewport' | 'toast' | 'title' | 'description' | 'action' | 'close';

export interface ToastProviderProps extends Pick<NebaStyleProps, 'variant' | 'size' | 'density'> {
  /** The default colour family. A single toast overrides it in `add`. */
  color?: NebaColor;
  /** @default 'bottom-end' */
  position?: ToastPosition;
  /**
   * How long a toast lasts by default, in milliseconds. `0` keeps every toast
   * up until it is closed. A toast with an `actionLabel` and no `timeout` of
   * its own stays up whatever this says.
   * @default 5000
   */
  timeout?: number;
  /**
   * How many are shown at once. The rest are kept and revealed as the stack
   * drains rather than being thrown away. Their timers run while they wait, so
   * a toast that waits longer than its `timeout` closes without being shown.
   * @default 3
   */
  limit?: number;
  /** How wide a toast is allowed to get. Numbers are pixels. @default 380 */
  width?: number | string;
  /**
   * Which language every toast's × is named in — a BCP 47 tag such as `ko`, `pt-BR` or
   * `zh-Hant`. Unsupported tags fall back to English.
   *
   * `closeLabel` write the words out instead; this is for the far more common
   * case where the page already knows its own language.
   */
  locale?: string;
  /** Accessible name of every toast's × button. Defaults to the `locale`'s word. */
  closeLabel?: string;
  /**
   * Accessible name of the region the stack lives in, which a screen reader can
   * jump to and F6 moves the focus into. Defaults to the `locale`'s word.
   */
  label?: string;
  /**
   * Class names for the parts of the stack. There is no `className` here — a
   * provider renders no element of its own to put one on.
   */
  classNames?: NebaSlots<ToastSlot>;
  children?: React.ReactNode;
}

/**
 * How a stack is pinned, per position.
 *
 * The viewport is full width in every case and the alignment is done with
 * `items-*`, rather than by pinning one edge and nudging the centre back with a
 * translate. That keeps the one transform this component could have wanted out
 * of it, and it means the same three classes serve all six positions.
 */
const viewportClasses: Record<ToastPosition, string> = {
  'top-start': 'top-0 items-start',
  'top-center': 'top-0 items-center',
  'top-end': 'top-0 items-end',
  'bottom-start': 'bottom-0 items-start flex-col-reverse',
  'bottom-center': 'bottom-0 items-center flex-col-reverse',
  'bottom-end': 'bottom-0 items-end flex-col-reverse'
};

/**
 * A toast floats over the page, so unlike everything else it carries a shadow
 * by default — level 3, the same as the Select popup and the Dialog.
 */
const rootClasses: Record<NebaVariant, string> = {
  solid:
    surfaceClasses +
    ' text-(--n-on-solid) bg-(--n-fill) ' +
    '[box-shadow:var(--neba-shadow-3),var(--neba-plate-solid)]',
  outline:
    surfaceClasses +
    ' border text-(--neba-fg) bg-(--n-panel-press) ' +
    '[border-color:var(--n-line)] ' +
    '[box-shadow:var(--neba-shadow-3),var(--neba-plate-glass)]',
  text:
    surfaceClasses +
    ' text-(--neba-fg) bg-(--n-panel-press) ' +
    '[box-shadow:var(--neba-shadow-3),var(--neba-plate-glass)]'
};

const accentClasses: Record<NebaVariant, string> = {
  solid: '',
  outline: 'text-(--n-on-tint)',
  text: 'text-(--n-on-tint)'
};

/** How urgently a toast of this colour is read out when it does not say. */
function priorityFor(color: NebaColor): 'low' | 'high' {
  return rolesFor[color] === 'alert' ? 'high' : 'low';
}

/**
 * The colour family of a `ToastProvider`, which a toast that names none is
 * drawn in, and whose `priority` it therefore takes.
 */
const ToastColorContext = React.createContext<NebaColor>('primary');

/**
 * The timeout a toast takes when it names none: `0` for one with an action,
 * which stays until it is closed, and the provider's for any other.
 */
function actionTimeout(actionLabel: React.ReactNode | undefined) {
  return actionLabel === undefined ? undefined : 0;
}

/**
 * Turns a Neba toast into the object Base UI's manager stores.
 *
 * The style props go into `data` rather than becoming top-level fields, because
 * `data` is the slot Base UI reserves for exactly this and the alternative —
 * shadowing the manager's own option names — is how a library ends up with two
 * `type` props that mean different things.
 */
function toManagerOptions(options: ToastOptions, fallback: NebaColor) {
  const { color, variant, icon, actionLabel, onAction, ...rest } = options;

  return {
    ...rest,
    timeout: rest.timeout ?? actionTimeout(actionLabel),
    priority: rest.priority ?? priorityFor(color ?? fallback),
    data: { color, variant, icon } satisfies ToastData,
    actionProps:
      actionLabel === undefined
        ? undefined
        : { children: actionLabel, onClick: onAction as React.MouseEventHandler<HTMLButtonElement> }
  };
}

/**
 * The same, for an update: only what the caller wrote.
 *
 * `update(id, { description })` went through the function above, which writes
 * `data` and `actionProps` whether or not they were given — so the colour, the
 * variant, the icon and the action button were replaced with nothing. A style
 * prop that is given is merged over the toast's own. A new colour with no
 * `priority` beside it brings its own priority, as a toast raised in it would.
 */
function toUpdateOptions(options: ToastOptions, previous: { data?: ToastData }) {
  const { color, variant, icon, actionLabel, onAction, ...rest } = options;
  const written = Object.fromEntries(
    Object.entries({
      ...rest,
      // An update that gives a toast an action keeps it up, as raising it with
      // one would have.
      timeout: rest.timeout ?? actionTimeout(actionLabel),
      priority: rest.priority ?? (color === undefined ? undefined : priorityFor(color))
    }).filter(([, value]) => value !== undefined)
  );
  const style = Object.fromEntries(
    Object.entries({ color, variant, icon }).filter(([, value]) => value !== undefined)
  );

  return {
    ...written,
    ...(Object.keys(style).length === 0 ? null : { data: { ...previous.data, ...style } }),
    ...(actionLabel === undefined
      ? null
      : {
          actionProps: {
            children: actionLabel,
            onClick: onAction as React.MouseEventHandler<HTMLButtonElement>
          }
        })
  };
}

/** The four things Base UI's manager does, without the list of toasts. */
type ToastManager = Pick<
  ReturnType<typeof BaseUIToast.useToastManager<ToastData>>,
  'add' | 'close' | 'update' | 'promise'
>;

/** What a toast that follows a promise says while it runs, and once it settles. */
interface ToastPromiseMessages<Value> {
  loading: ToastOptions;
  success: ToastOptions | ((value: Value) => ToastOptions);
  error: ToastOptions | ((error: unknown) => ToastOptions);
}

/** The same, in the shape Base UI's manager takes. */
function toPromiseOptions<Value>(options: ToastPromiseMessages<Value>, fallback: NebaColor) {
  return {
    loading: toManagerOptions(options.loading, fallback),
    success: (value: Value) =>
      toManagerOptions(
        typeof options.success === 'function' ? options.success(value) : options.success,
        fallback
      ),
    error: (error: unknown) =>
      toManagerOptions(
        typeof options.error === 'function' ? options.error(error) : options.error,
        fallback
      )
  };
}

/** The four methods `useToast` returns beside `toasts`, and all `useToastActions` does. */
export interface ToastActions {
  /** Raises a toast and returns its id. */
  add: (options: ToastOptions) => string;
  /** Closes one toast, or every toast when called with nothing. */
  close: (id?: string) => void;
  /** Changes a toast already on screen. */
  update: (id: string, options: ToastOptions) => void;
  /**
   * One toast that follows a promise: the loading message while it runs,
   * then the success or the error. `timeout: 0` is applied to the loading
   * state by Base UI, so a slow request cannot dismiss its own toast.
   */
  promise: <Value>(promise: Promise<Value>, options: ToastPromiseMessages<Value>) => Promise<Value>;
}

/**
 * Where a `ToastProvider` keeps Base UI's manager for `useToastActions`.
 *
 * The ref rather than the methods: built here, the methods and the option
 * mapping behind them were a cost on every page with a provider, whether or
 * not anything on it called the hook — 0.4 kB of a provider that was 14.7.
 * Built in the hook, they are in the bundle of a page that uses it, and the
 * provider carries the context and the bridge below.
 */
const ToastManagerContext = React.createContext<React.RefObject<ToastManager | null> | null>(null);

/**
 * Raises toasts from anywhere under a `ToastProvider`.
 *
 * A hook rather than a component, because the thing a caller has at the moment
 * a toast is warranted is a click handler, not a place in the tree — and a
 * `<Toast open={…}/>` they would have to keep mounted, with a piece of state per
 * message, is the shape this component exists to avoid.
 *
 * It also returns `toasts`, which is a subscription: a component that calls it
 * renders again every time a toast is added, updated or closed anywhere on the
 * page. `useToastActions` is the same four methods without it.
 */
export function useToast() {
  const manager = BaseUIToast.useToastManager<ToastData>();
  /*
   * The four methods keep one identity while the provider's colour stays put,
   * and read the manager through this. Base UI hands back a new manager every time the
   * list of toasts changes, and methods rebuilt with it made the natural
   * `useEffect(() => { if (error) add(…) }, [error, add])` add a toast, get a
   * new `add`, and run again, for ever.
   */
  const managerRef = React.useRef(manager);
  const color = React.useContext(ToastColorContext);

  useLayoutEffectOnClient(() => {
    managerRef.current = manager;
  });

  const methods = React.useMemo<ToastActions>(
    () => ({
      add: (options) => managerRef.current.add(toManagerOptions(options, color)),
      close: (id) => managerRef.current.close(id),
      update: (id, options) =>
        managerRef.current.update(id, (previous) => toUpdateOptions(options, previous)),
      promise: (promise, options) =>
        managerRef.current.promise(promise, toPromiseOptions(options, color))
    }),
    [color]
  );

  return React.useMemo(
    () => ({
      ...methods,
      /** Every toast currently in the stack, newest first. */
      toasts: manager.toasts
    }),
    [methods, manager.toasts]
  );
}

/**
 * The four methods `useToast` returns, without the list of toasts.
 *
 * A component that only raises toasts — a form that reports its submit, a hook
 * that reports a failed request — has no use for the list, and reading it
 * through `useToast` drew that component again for every toast anywhere on
 * the page. This reads a ref the `ToastProvider` never replaces, so a
 * component that calls it renders only for reasons of its own, and the four
 * methods keep one identity while the provider's colour stays put.
 */
export function useToastActions(): ToastActions {
  const managerRef = React.useContext(ToastManagerContext);
  const color = React.useContext(ToastColorContext);

  if (!managerRef) {
    throw new Error('neba: useToastActions() needs a <ToastProvider> above it.');
  }

  return React.useMemo<ToastActions>(() => {
    const manager = () => {
      if (!managerRef.current) {
        throw new Error('neba: a toast was raised before its <ToastProvider> had mounted.');
      }

      return managerRef.current;
    };

    return {
      add: (options) => manager().add(toManagerOptions(options, color)),
      close: (id) => manager().close(id),
      update: (id, options) =>
        manager().update(id, (previous) => toUpdateOptions(options, previous)),
      promise: (promise, options) => manager().promise(promise, toPromiseOptions(options, color))
    };
  }, [managerRef, color]);
}

/**
 * Hands the provider Base UI's manager, from inside the Base UI provider that
 * owns it.
 *
 * `useToastActions` needs a manager, and the one public way to reach it is
 * `useToastManager`, which subscribes to the list. A component of
 * nothing but that, rendered before the provider's children, takes the
 * subscription on a leaf that draws nothing. Base UI's `createToastManager`
 * was the other way and was measured out: a manager made that way is
 * subscribed to in an effect of the provider's, which runs after its
 * children's, so a toast raised from a child's mount effect was dropped.
 *
 * Written in a layout effect, which runs before any child's effect: this is
 * the first child, and a layout effect runs before every passive one.
 */
function ToastManagerBridge({ managerRef }: { managerRef: React.RefObject<ToastManager | null> }) {
  const manager = BaseUIToast.useToastManager<ToastData>();

  useLayoutEffectOnClient(() => {
    managerRef.current = manager;
  });

  return null;
}

interface ToastItemProps extends Pick<ToastProviderProps, 'variant' | 'size' | 'density'> {
  toast: BaseUIToast.Root.ToastObject<ToastData>;
  color: NebaColor;
  size: NebaSize;
  closeLabel: string;
  /** Which way it can be flicked away, derived from where the stack is pinned. */
  swipeDirection: ('up' | 'down' | 'left' | 'right')[];
  classNames?: NebaSlots<ToastSlot>;
}

function ToastItem({
  toast,
  variant: providerVariant,
  color: providerColor,
  size,
  density,
  closeLabel,
  swipeDirection,
  classNames
}: ToastItemProps) {
  const variant = toast.data?.variant ?? providerVariant ?? 'outline';
  const color = toast.data?.color ?? providerColor;
  const glyph = toast.data?.icon === undefined ? severityIcon(color) : toast.data.icon;
  const accent = accentClasses[variant];
  const titled = hasContent(toast.title);

  return (
    <BaseUIToast.Root
      toast={toast}
      swipeDirection={swipeDirection}
      className={cx(
        'pointer-events-auto flex w-full items-start',
        boxPaddingClasses[density ?? 'default'][size],
        radiusClasses[size],
        sheetSectionGapClasses[size],
        sheetBodyClasses[size],
        rootClasses[variant],
        iconClasses,
        // Base UI still moves it while a finger is dragging it, which is the
        // reader's hand rather than a state change, and it stops the moment the
        // finger lifts.
        popupFadeClasses,
        // A toast flicked away fades where the finger let go of it. Base UI
        // moves it with an inline `transform` only while the finger is down,
        // so without this it was back in its place for the length of the fade.
        'data-[swipe-direction]:data-[ending-style]:[translate:var(--toast-swipe-movement-x)_var(--toast-swipe-movement-y)]',
        // A toast pushed out by the limit is kept in the DOM so it can come
        // back; it just has nothing to say while it waits.
        'data-[limited]:hidden',
        // No `[outline:none]` beside it: the ring is already declared at rest
        // and is the whole of what the UA would have drawn, and two `outline`
        // shorthands of equal specificity are decided by the order Tailwind
        // generated them in rather than by intent.
        focusRingClasses,
        classNames?.toast
      )}
      style={controlSlots(color, 3, variant)}
    >
      {hasContent(glyph) ? (
        <span className={`flex h-[1lh] shrink-0 items-center ${accent}`}>{glyph}</span>
      ) : null}

      <div className={`flex min-w-0 flex-1 flex-col ${sheetHeaderGapClasses[size]}`}>
        <BaseUIToast.Title
          className={cx(
            sheetTitleHeadingClasses,
            'font-semibold',
            sheetTitleClasses[size],
            accent,
            classNames?.title
          )}
        />
        <BaseUIToast.Description
          className={cx(
            titled && variant !== 'solid' ? 'text-(--neba-muted-fg)' : '',
            classNames?.description
          )}
        />
      </div>

      <BaseUIToast.Action
        className={cx(
          'flex h-[1lh] shrink-0 cursor-pointer items-center rounded-full px-2',
          'font-medium underline-offset-2',
          accent || 'text-(--n-on-solid)',
          'hover:underline',
          'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2',
          metaTextClasses[size],
          classNames?.action
        )}
      />

      <span className="flex h-[1lh] shrink-0 items-center">
        <BaseUIToast.Close
          aria-label={closeLabel}
          className={cx(
            'relative inline-flex size-[1.15em] cursor-pointer items-center justify-center rounded-full',
            hitAreaClasses,
            inkWashClasses,
            'focus-visible:[outline:2px_solid_var(--n-ring)] focus-visible:outline-offset-2',
            classNames?.close
          )}
        >
          <CloseIcon />
        </BaseUIToast.Close>
      </span>
    </BaseUIToast.Root>
  );
}

/** The stack itself. Rendered by the provider, never by a caller. */
function ToastViewport(
  props: Required<Pick<ToastProviderProps, 'position' | 'size' | 'width'>> &
    Pick<ToastProviderProps, 'variant' | 'density' | 'classNames'> & {
      color: NebaColor;
      closeLabel: string;
      regionLabel: string;
    }
) {
  const { toasts } = BaseUIToast.useToastManager<ToastData>();
  const { position, width, classNames, regionLabel, ...rest } = props;

  // One array rather than a fresh one per render. Every toast on screen is
  // handed it, and a new identity each time is a new prop each time on every
  // one of them.
  const swipeDirection = React.useMemo<('up' | 'down' | 'left' | 'right')[]>(
    () => [position.startsWith('top') ? 'up' : 'down', 'left', 'right'],
    [position]
  );

  return (
    <BaseUIToast.Portal>
      {/* `neba-portal` is a hook, not a style: a portalled surface leaves the
          subtree a host may have scoped its CSS reset to. */}
      <BaseUIToast.Viewport
        aria-label={regionLabel}
        className={cx(
          // Full width and `pointer-events-none`, so the strip across the top or
          // the bottom of the page is not a wall the rest of the app is behind.
          // The toasts themselves take their events back.
          'neba-portal pointer-events-none fixed inset-x-0 flex flex-col gap-2 p-4',
          // One step above every other portalled surface. On the same z-index
          // the later portal wins, and this one mounts with the provider, so a
          // dialog opened afterwards covered the toast it raised. The step is
          // worked out here rather than declared in `styles.css`, so it follows
          // `--neba-z-portal` wherever a host sets it.
          'z-(--neba-z-toast,calc(var(--neba-z-portal)+1))',
          viewportClasses[position],
          classNames?.viewport
        )}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="w-full"
            style={{ maxWidth: typeof width === 'number' ? `${width}px` : width }}
          >
            <ToastItem
              toast={toast}
              swipeDirection={swipeDirection}
              classNames={classNames}
              {...rest}
            />
          </div>
        ))}
      </BaseUIToast.Viewport>
    </BaseUIToast.Portal>
  );
}

/**
 * Puts the toast stack on the page and lets anything under it raise a message.
 *
 * Wrap the application once. Everything about how a toast *looks* is decided
 * here — where the stack sits, how wide it is, which surface it wears, how long
 * it lasts — so the call site stays the one thing it should be: what happened.
 *
 * Base UI owns the parts of this that are genuinely hard and invisible when
 * they work: the timers and their pausing on hover and on window blur, the
 * limit, the swipe, the F6 focus hotkey, and the live region that makes a
 * message that appeared out of nowhere reach a screen reader at all.
 */
export function ToastProvider(rawProps: ToastProviderProps) {
  const {
    variant = 'outline',
    size = 'md',
    color = 'primary',
    density = 'default',
    position = 'bottom-end',
    timeout = 5000,
    limit = 3,
    width = 380,
    locale,
    closeLabel,
    label,
    classNames,
    children
  } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale']);

  const messages = useMessages(actionMessages, locale);
  const toastWords = useMessages(toastMessages, locale);

  // The manager `useToastActions` reads, filled by the bridge below.
  const managerRef = React.useRef<ToastManager | null>(null);

  return (
    <BaseUIToast.Provider timeout={timeout} limit={limit}>
      <ToastManagerBridge managerRef={managerRef} />
      <ToastManagerContext.Provider value={managerRef}>
        <ToastColorContext.Provider value={color}>{children}</ToastColorContext.Provider>
      </ToastManagerContext.Provider>
      <ToastViewport
        position={position}
        variant={variant}
        size={size}
        color={color}
        density={density}
        width={width}
        closeLabel={closeLabel ?? messages.close}
        regionLabel={label ?? toastWords.label}
        classNames={classNames}
      />
    </BaseUIToast.Provider>
  );
}
