import { describe, expect, it } from 'vitest';
import { formatFileSize } from 'neba';

describe('formatFileSize', () => {
  it('writes a size in the units a file browser shows', () => {
    expect(formatFileSize(999)).toBe('999 B');
    expect(formatFileSize(2500)).toBe('2.5 kB');
    expect(formatFileSize(24000)).toBe('24 kB');
    expect(formatFileSize(1400000)).toBe('1.4 MB');
    expect(formatFileSize(5 * 1000 ** 5)).toBe('5000 TB');
  });

  // The unit was chosen before the number was rounded, which wrote 9,960 B as
  // `10.0 kB` and 999,600 B as `1000 kB`.
  it('rounds before it settles the unit', () => {
    expect(formatFileSize(9949)).toBe('9.9 kB');
    expect(formatFileSize(9960)).toBe('10 kB');
    expect(formatFileSize(999499)).toBe('999 kB');
    expect(formatFileSize(999600)).toBe('1.0 MB');
    expect(formatFileSize(999_600_000)).toBe('1.0 GB');
  });
});
