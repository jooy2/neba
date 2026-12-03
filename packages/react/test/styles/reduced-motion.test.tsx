/**
 * The reduced-motion override, checked against the rule rather than a media
 * emulation the test runner cannot do.
 *
 * The durations are declared on `:root` and again on every element that forces
 * the light theme, so a nested `.light` box does not inherit the override from
 * `:root` — it redeclares the values the override was meant to replace. The
 * override has to name each of those roots itself.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { AnimateFade, Button } from 'neba';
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

/** The rules inside `@media (prefers-reduced-motion: reduce)` that zero a duration. */
function reducedMotionRules(): CSSStyleRule[] {
  const rules = [...(sheet.sheet?.cssRules ?? [])];

  return rules
    .filter(
      (rule): rule is CSSMediaRule =>
        rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion')
    )
    .flatMap((media) => [...media.cssRules])
    .filter(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule && rule.style.getPropertyValue('--neba-duration') !== ''
    );
}

describe('prefers-reduced-motion', () => {
  it('reaches every root the durations are declared on', () => {
    const rules = reducedMotionRules();
    const light = document.createElement('div');
    const themed = document.createElement('div');

    light.className = 'light';
    themed.setAttribute('data-theme', 'light');
    document.body.append(light, themed);

    try {
      expect(rules.length).toBeGreaterThan(0);

      for (const element of [document.documentElement, light, themed]) {
        expect(rules.some((rule) => element.matches(rule.selectorText))).toBe(true);
      }
    } finally {
      light.remove();
      themed.remove();
    }
  });

  // `animation: none` left `mode="out"` content on screen and never fired
  // `animationend`, so a component unmounted on it never went.
  it('cuts a running effect to its last frame and leaves a waiting one as it is', () => {
    const rules = [...(sheet.sheet?.cssRules ?? [])]
      .filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion')
      )
      .flatMap((media) => [...media.cssRules])
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule);
    const running = rules.find((rule) => rule.selectorText === '.neba-anim');
    const held = document.createElement('div');

    held.className = 'neba-anim neba-anim-fade';
    held.setAttribute('data-state', 'paused');

    expect(running?.style.animationDuration).toBe('1ms');
    expect(running?.style.animationName).toBe('');
    expect(
      rules.some((rule) => held.matches(rule.selectorText) && rule.style.animationName === 'none')
    ).toBe(true);
  });

  // An exit held after it ran sits on its last frame, with the content gone,
  // and `animation: none` put the content back on screen.
  it('leaves a held exit on the frame it is held at', async () => {
    const rules = [...(sheet.sheet?.cssRules ?? [])]
      .filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion')
      )
      .flatMap((media) => [...media.cssRules])
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule);
    const screen = await render(
      <AnimateFade mode="out" trigger="manual" play={false}>
        <p>Leaving</p>
        <p>Also leaving</p>
      </AnimateFade>
    );
    const exit = screen.getByText('Leaving').element().parentElement as HTMLElement;
    const staggered = await render(
      <AnimateFade mode="out" trigger="manual" play={false} stagger={60}>
        <p>One</p>
        <p>Two</p>
      </AnimateFade>
    );
    const child = staggered.getByText('One').element();

    expect(exit).toHaveAttribute('data-state', 'paused');
    expect(exit).toHaveAttribute('data-mode', 'out');

    for (const element of [exit, child]) {
      expect(
        rules.some(
          (rule) => element.matches(rule.selectorText) && rule.style.animationName === 'none'
        )
      ).toBe(false);
    }
  });

  // The working ring in a Button, a TextField and a running agent row turned on
  // Tailwind's `animate-spin`, which nothing here slowed.
  it('slows the working ring rather than leaving it at full speed', async () => {
    const rules = [...(sheet.sheet?.cssRules ?? [])]
      .filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion')
      )
      .flatMap((media) => [...media.cssRules])
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule);
    const screen = await render(<Button loading>Save</Button>);
    const ring = screen.container.querySelector('svg');

    expect(ring).not.toBeNull();
    expect(
      rules.some((rule) => ring!.matches(rule.selectorText) && rule.style.animationDuration !== '')
    ).toBe(true);
  });

  // The case the redeclaration exists for: a light box inside a dark one, which
  // is a preview of the other theme on a page that is already in one.
  it('reaches a light root nested inside a dark one', () => {
    const rules = reducedMotionRules();
    const dark = document.createElement('div');
    const light = document.createElement('div');

    dark.className = 'dark';
    light.className = 'light';
    dark.append(light);
    document.body.append(dark);

    try {
      expect(rules.some((rule) => light.matches(rule.selectorText))).toBe(true);
    } finally {
      dark.remove();
    }
  });
});
