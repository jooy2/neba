/**
 * What a test hands `Emulation.setEmulatedMedia` to end an emulation of its
 * own. The page keeps one override per media feature, whichever session wrote
 * it last, and an empty list takes away the ones this session wrote. After a
 * test that emulated the motion preference, that leaves the page on the
 * system's rather than on the `no-preference` `vitest.config.ts` asks
 * Playwright for, and Chromium on the macOS and Windows runners, which ask for
 * less motion, then measured every transition in the next file as zero.
 */
export const contextMedia = {
  features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }]
};
