/**
 * A code block's line numbers and prompts, as the accessibility tree meets them.
 *
 * Both are generated content, which a screen reader reads like any other text,
 * so each is given the empty alternative text `content` takes after a slash.
 * Checked through the CSSOM: what matters is that the declaration the browser
 * kept is the one with the alternative. And the face, size and leading a block
 * is handed, which have to land on the lines rather than on a box the lines'
 * own classes then override.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { CodeBlock } from 'neba';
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

function ruleFor(selector: string): CSSStyleRule | undefined {
  return [...(sheet.sheet?.cssRules ?? [])].find(
    (rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && rule.selectorText === selector
  );
}

describe('code lines', () => {
  it('gives the line number and the prompt no alternative text to be read', () => {
    for (const selector of [
      '.neba-code-line[data-line]::before',
      '.neba-code-line[data-prompt]::after'
    ]) {
      const content = ruleFor(selector)?.style.getPropertyValue('content');

      expect(content, selector).toMatch(/^attr\(data-(line|prompt)\) \/ (''|"")$/);
    }
  });
});

describe('code typeface', () => {
  // All three were set on the root, under the `<pre>`'s `font-mono` and the
  // size ladder's class on the box around the lines, so none reached the code.
  it('sets the code in the face, size and leading it is handed', async () => {
    const screen = await render(
      <CodeBlock
        code="const a = 1;"
        title="main.ts"
        fontFamily="Georgia, serif"
        fontSize={15}
        lineHeight={2}
      />
    );
    const code = screen.container.querySelector('.neba-code-line > code')!;
    const style = getComputedStyle(code);

    expect(style.fontFamily).toMatch(/^Georgia/);
    expect(style.fontSize).toBe('15px');
    expect(style.lineHeight).toBe('30px');
    expect(getComputedStyle(screen.getByText('main.ts').element()).fontFamily).toMatch(/^Georgia/);
  });
});
