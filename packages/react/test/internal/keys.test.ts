/**
 * The key vocabulary, read rather than drawn.
 *
 * These are the cases that made the file exist: `Shortcut` understood `Cmd`,
 * `Command`, `Meta` and `Esc` and the binding side did not, so a correct key
 * cap sat on the screen over a combination that could never fire. Every alias
 * the display table accepts has to match here too, or the label is a claim
 * nobody checked.
 *
 * The platform is whatever this browser is running on, so `Mod` is asserted
 * against `readOS()` rather than against a guess.
 */
import { describe, expect, it } from 'vitest';
import {
  canonicalKey,
  matchesShortcut,
  readOS,
  resolveOS,
  tokenize,
  type KeyPress
} from '../../src/internal/keys.js';

const mac = readOS() === 'mac';

/** A keystroke, with nothing held unless it is named. */
function press(key: string, held: Partial<KeyPress> = {}): KeyPress {
  return {
    key,
    code: key.length === 1 && key >= 'a' && key <= 'z' ? `Key${key.toUpperCase()}` : key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...held
  };
}

/** Whatever `Mod` resolves to here. */
const mod = mac ? { metaKey: true } : { ctrlKey: true };

/*
 * The three sources are asked in order, and the order is the whole rule. This
 * cannot be asserted through `readOS()` — the browser running this suite
 * reports one combination and it is not the one that broke.
 */
describe('resolveOS', () => {
  const SAFARI =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

  it('takes the first source that says anything', () => {
    expect(resolveOS('macOS', 'MacIntel', SAFARI)).toBe('mac');
    expect(resolveOS('Windows', 'Win32', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(
      'windows'
    );
    expect(resolveOS('Linux', 'Linux x86_64', 'Mozilla/5.0 (X11; Linux x86_64)')).toBe('linux');
  });

  /*
   * A WebKit build off macOS reports its own platform and Safari-on-macOS's
   * user agent string. Matched together they read as a Mac, and `Mod` then
   * binds Command on a keyboard that has no Command key.
   */
  it('does not read a Mac user agent over a platform that is not one', () => {
    expect(resolveOS(undefined, 'Linux x86_64', SAFARI)).toBe('linux');
    expect(resolveOS(undefined, 'Win32', SAFARI)).toBe('windows');
    expect(resolveOS('', 'Win32', SAFARI)).toBe('windows');
  });

  it('falls back to the user agent, and only when nothing above it answered', () => {
    expect(resolveOS(undefined, '', SAFARI)).toBe('mac');
    expect(resolveOS('', '', 'Mozilla/5.0 (X11; Linux x86_64)')).toBe('linux');
    expect(resolveOS(undefined, undefined, undefined)).toBe('linux');
  });

  it('reads a phone and a tablet as the platform their keyboards behave like', () => {
    expect(resolveOS(undefined, 'iPhone', undefined)).toBe('mac');
    expect(resolveOS(undefined, 'iPad', undefined)).toBe('mac');
  });
});

describe('tokenize', () => {
  it('splits on + and drops what a trailing one leaves behind', () => {
    expect(tokenize('Mod+Shift+P')).toEqual(['Mod', 'Shift', 'P']);
    expect(tokenize('Ctrl++')).toEqual(['Ctrl']);
    expect(tokenize(['Ctrl', '+'])).toEqual(['Ctrl', '+']);
  });

  it('trims around the separator', () => {
    expect(tokenize(' Mod + Enter ')).toEqual(['Mod', 'Enter']);
  });
});

describe('canonicalKey', () => {
  it('reads a token off the alias table only, never off its prototype', () => {
    expect(['__proto__', 'constructor', 'toString'].map(canonicalKey)).toEqual([
      'proto',
      'constructor',
      'tostring'
    ]);
  });

  it('folds the spellings one key already has', () => {
    expect(['Cmd', 'Command', 'Win', 'Super'].map(canonicalKey)).toEqual([
      'meta',
      'meta',
      'meta',
      'meta'
    ]);
    expect(['Esc', 'Escape'].map(canonicalKey)).toEqual(['escape', 'escape']);
    expect(['Return', 'Enter'].map(canonicalKey)).toEqual(['enter', 'enter']);
    expect(['Up', 'ArrowUp', 'arrow up'].map(canonicalKey)).toEqual([
      'arrowup',
      'arrowup',
      'arrowup'
    ]);
  });

  it('names the space bar before the punctuation is stripped', () => {
    // `' '` is the one `KeyboardEvent.key` that would otherwise fold to nothing.
    expect(canonicalKey(' ')).toBe('space');
    expect(canonicalKey('Space')).toBe('space');
    expect(canonicalKey('Spacebar')).toBe('space');
  });

  it('leaves a key it does not know alone, lowercased', () => {
    expect(canonicalKey('F5')).toBe('f5');
    expect(canonicalKey('PageDown')).toBe('pagedown');
  });
});

describe('matchesShortcut', () => {
  it('matches the plain key', () => {
    expect(matchesShortcut(press('Enter'), 'Enter')).toBe(true);
    expect(matchesShortcut(press('Enter'), 'Return')).toBe(true);
    expect(matchesShortcut(press('Escape'), 'Esc')).toBe(true);
    expect(matchesShortcut(press('a'), 'A')).toBe(true);
  });

  it('resolves Mod to this platform', () => {
    expect(matchesShortcut(press('k', mod), 'Mod+K')).toBe(true);
    expect(matchesShortcut(press('k', mac ? { ctrlKey: true } : { metaKey: true }), 'Mod+K')).toBe(
      false
    );
  });

  it('binds every spelling Shortcut draws', () => {
    // The bug this file was written for: all four of these render a correct key
    // cap, and only the first of them used to fire.
    const held = mac ? { metaKey: true } : { ctrlKey: true };
    const spelling = mac ? ['Cmd+K', 'Command+K', 'Meta+K'] : ['Ctrl+K', 'Control+K'];

    for (const shortcut of spelling) {
      expect([shortcut, matchesShortcut(press('k', held), shortcut)]).toEqual([shortcut, true]);
    }
  });

  it('matches the modifiers exactly, so Enter and Mod+Enter never both fire', () => {
    expect(matchesShortcut(press('Enter', mod), 'Enter')).toBe(false);
    expect(matchesShortcut(press('Enter'), 'Mod+Enter')).toBe(false);
    expect(matchesShortcut(press('Enter', mod), 'Mod+Enter')).toBe(true);
  });

  it('counts Shift as a modifier that has to be named', () => {
    expect(matchesShortcut(press('P', { ...mod, shiftKey: true }), 'Mod+Shift+P')).toBe(true);
    expect(matchesShortcut(press('P', { ...mod, shiftKey: true }), 'Mod+P')).toBe(false);
  });

  // `?` is typed with Shift held, and the exact Shift match meant the
  // `useShortcut('?')` the docs show could never fire.
  it('fires a punctuation key whichever way Shift had to be held to type it', () => {
    expect(matchesShortcut(press('?', { shiftKey: true }), '?')).toBe(true);
    expect(matchesShortcut(press('?'), '?')).toBe(true);
    expect(matchesShortcut(press('?', { ...mod, shiftKey: true }), 'Mod+?')).toBe(true);
    expect(matchesShortcut(press('?', { shiftKey: true }), 'Mod+?')).toBe(false);
  });

  it('still requires Shift to be named for a letter or a digit', () => {
    expect(matchesShortcut(press('K', { shiftKey: true }), 'K')).toBe(false);
    expect(matchesShortcut(press('1', { shiftKey: true }), '1')).toBe(false);
  });

  it('falls back to the physical key when a modifier changed what was typed', () => {
    // Alt+K on a Mac reports a `key` of `˚`. Without the `code` fallback every
    // Alt combination in the library would quietly stop working there.
    expect(matchesShortcut({ ...press('˚'), code: 'KeyK', altKey: true }, 'Alt+K')).toBe(true);
    expect(matchesShortcut({ ...press('˚'), code: 'KeyJ', altKey: true }, 'Alt+K')).toBe(false);
  });

  // On AZERTY the Z is where QWERTY has W. The layout said the key was `z`,
  // and the fallback to the physical position made Ctrl+Z match `Ctrl+W` too.
  it('does not fall back to the physical key when the layout typed another letter', () => {
    const azertyZ = { ...press('z'), code: 'KeyW', ctrlKey: true };

    expect(matchesShortcut(azertyZ, 'Ctrl+Z')).toBe(true);
    expect(matchesShortcut(azertyZ, 'Ctrl+W')).toBe(false);
    expect(matchesShortcut({ ...press('1'), code: 'Digit2' }, '2')).toBe(false);

    // A layout that types no Latin letter on the key still reaches it.
    expect(matchesShortcut({ ...press('с'), code: 'KeyC', ctrlKey: true }, 'Ctrl+C')).toBe(true);
  });

  // A syllable typed through an input method is built over several keydowns,
  // and every one reaches the page; a bound Mod+Enter fired mid-word.
  it('never matches a keystroke an input method is holding', () => {
    const enter = { ...press('Enter'), ...mod };

    expect(matchesShortcut(enter, 'Mod+Enter')).toBe(true);
    expect(matchesShortcut({ ...enter, isComposing: true }, 'Mod+Enter')).toBe(false);
    expect(matchesShortcut({ ...enter, nativeEvent: { isComposing: true } }, 'Mod+Enter')).toBe(
      false
    );
    expect(matchesShortcut({ ...enter, keyCode: 229 }, 'Mod+Enter')).toBe(false);
  });

  it('never matches a combination it cannot read', () => {
    expect(matchesShortcut(press('k', mod), 'Hyper+K')).toBe(false);
    expect(matchesShortcut(press('k'), '')).toBe(false);
  });
});
