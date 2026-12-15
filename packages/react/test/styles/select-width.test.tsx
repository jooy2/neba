/**
 * A multiple Select's trigger, measured with the stylesheet on.
 *
 * The trigger is as wide as the widest label it could show, and a multiple
 * select joins any number of them, so its value is the one thing that could
 * be longer than every sample. `truncate` alone draws it cut short and still
 * lets it widen the trigger, which no component test can see without the
 * stylesheet.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Select } from 'neba';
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

const channels = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'push', label: 'Push notification' },
  { value: 'slack', label: 'Slack' }
];

function triggerOf(container: HTMLElement): HTMLElement {
  return container.querySelector<HTMLElement>('[role="combobox"]')!;
}

describe('a multiple Select', () => {
  it('keeps the width of its widest label however many are chosen', async () => {
    const screen = await render(
      <div className="inline-block">
        <Select multiple items={channels} label="Notify by" value={['email']} />
      </div>
    );
    const one = triggerOf(screen.container).getBoundingClientRect().width;

    await screen.rerender(
      <div className="inline-block">
        <Select
          multiple
          items={channels}
          label="Notify by"
          value={['email', 'sms', 'push', 'slack']}
        />
      </div>
    );
    const trigger = triggerOf(screen.container);
    await expect.element(trigger).toHaveTextContent('Email, SMS, Push notification, Slack');

    expect(trigger.getBoundingClientRect().width).toBe(one);

    // The list is drawn cut short rather than spilling past the chevron.
    const value = trigger.querySelector<HTMLElement>('span > span')!;
    expect(value.scrollWidth).toBeGreaterThan(value.clientWidth);
    expect(getComputedStyle(value).textOverflow).toBe('ellipsis');
  });

  it('still fills a full-width trigger', async () => {
    const screen = await render(
      <div style={{ width: 480 }}>
        <Select fullWidth multiple items={channels} label="Notify by" value={['email', 'sms']} />
      </div>
    );
    const trigger = triggerOf(screen.container);
    const value = trigger.querySelector<HTMLElement>('span > span')!;

    expect(trigger.getBoundingClientRect().width).toBe(480);
    expect(value.getBoundingClientRect().width).toBeGreaterThan(300);
  });
});
