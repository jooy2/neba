'use client';

import * as React from 'react';
import { useRender } from '@base-ui/react/use-render';
import {
  animBaseClass,
  animationClasses,
  isInfinite,
  MIN_BLINK_DURATION,
  staggerChildren,
  transitionParts,
  useAnimationRun
} from '../../internal/animate.js';
import {
  graphemesOf,
  portableGraphemesOf,
  portableWordsOf,
  textOf,
  wordsOf
} from '../../internal/text.js';
import { cx, srOnlyClasses } from '../../internal/styles.js';
import type {
  NebaAnimateProps,
  NebaAnimation,
  NebaSide,
  NebaStaggerProps,
  NebaTimelineProps
} from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useHydrated } from '../../internal/media.js';

/** What a piece is. */
export type NebaSplitBy = 'word' | 'character';

export interface AnimateSplitProps
  extends
    NebaAnimateProps,
    NebaStaggerProps,
    NebaTimelineProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, 'children'> {
  /** The text, when it is easier to pass than to nest. Overrides `children`. */
  text?: string;
  /**
   * What one piece is. `word` is the default and the one to reach for: a
   * heading of eight words is eight boxes, and the same heading by character is
   * forty-six.
   * @default 'word'
   */
  by?: NebaSplitBy;
  /**
   * Which effect each piece arrives on — the library's own vocabulary, so a
   * split heading's fade and an `AnimateFade` are the same fade.
   * @default 'slide'
   */
  effect?: NebaAnimation;
  /** Which edge a `slide` piece comes from. @default 'bottom' */
  from?: NebaSide;
  /** How far a `slide` piece travels. @default '0.4em' */
  distance?: number | string;
  /** Where a `grow` or `zoom` piece starts, as a multiple of its final size. */
  scale?: number;
  /** How far a `rotate` piece turns from, in degrees. */
  angle?: number;
  /** Which edge a `reveal` piece is wiped from. */
  side?: NebaSide;
  /**
   * Which language the text is in, for finding the word and character
   * boundaries. A word boundary is not a space in Japanese, Thai or Chinese.
   */
  locale?: string;
  /**
   * Renders something other than a `<span>`. A `<span>` by default, so it can
   * sit inside a sentence or a Statistic's value. Base UI's own escape hatch.
   */
  render?: useRender.RenderProp;
  /** The text to split. Only text is split — an element contributes its words. */
  children?: React.ReactNode;
}

/**
 * A line of text arriving a word — or a letter — at a time.
 *
 * `AnimateAppear` walked down a list a child at a time; this walks along a
 * sentence. The difference is only where the pieces come from, which is why
 * everything below the split is the same machinery: one `@keyframes` per piece,
 * held back by its place in the line.
 *
 * The whole string is in the document from the first frame — in a clipped box
 * for a screen reader, which reads it once and is not made to sit through the
 * performance — and what animates is a visible copy that is `aria-hidden`. That
 * is `AnimateTyping`'s arrangement and it is here for the same two reasons: the
 * effect costs a reader who cannot see it nothing, and a find-in-page still
 * finds the sentence rather than forty-six separate letters.
 *
 * Every piece is an `inline-block`, which is what lets it be moved at all — an
 * inline box cannot be translated up. Each keeps the space that followed it, so
 * a line still breaks between words and never inside the gap. Split by
 * character, the pieces of a word are held in a span that does not wrap, and
 * the space after it is left outside, which is where the line breaks.
 *
 * The clipped string is the only text the element holds. Every piece, and every
 * space between the words of a line split by character, is drawn as generated
 * content off a data attribute — as the width sizer draws its samples — so a
 * copy, a crawler and `textContent` read the sentence once, with its spaces,
 * rather than the sentence followed by its pieces run together.
 */
export const AnimateSplit = React.forwardRef<HTMLElement, AnimateSplitProps>(
  function AnimateSplit(rawProps, ref) {
    const {
      text,
      by = 'word',
      effect = 'slide',
      duration = 520,
      delay = 0,
      easing,
      repeat,
      alternate,
      paused,
      trigger = 'mount',
      play,
      once = true,
      threshold = 0.2,
      stagger = 45,
      durationStep = 0,
      reverse = false,
      timeline,
      range,
      from = 'bottom',
      distance = '0.4em',
      scale,
      angle,
      side,
      locale,
      render,
      className,
      style,
      children,
      ...props
    } = useStyleDefaults(rawProps, ['locale']);
    // A blink that ran once would be a flicker, so a blink has no end unless it
    // is given one, as it does everywhere else; the trigger has to agree.
    const cycles = repeat ?? (effect === 'blink' ? 'infinite' : 1);
    const run = useAnimationRun({
      caller: props,
      // The pieces, anywhere inside the copy a screen reader is not read. They
      // hold only text, so nothing of anybody else's can match below them.
      parts: ':scope > [aria-hidden] .neba-anim',
      trigger,
      play,
      once,
      threshold,
      paused,
      infinite: isInfinite(cycles)
    });

    // A scroll-driven animation has no clock to be paused against, and one held
    // for a trigger shows nothing at all: the scroll position is the trigger.
    // The rule `useAnimateElement` keeps for the effects built on it.
    const state = timeline === 'view' ? 'running' : run.state;

    const source = text ?? textOf(children);

    /*
     * Cut the same way on every engine until the page has hydrated, and by the
     * segmenter after. Every piece is an element, and `Intl.Segmenter` does not
     * agree with itself across engines — Firefox cuts Japanese and Thai into
     * other words, and before 125 has no segmenter at all — so a server and a
     * browser that cut a line differently rendered a different number of
     * elements, and React threw the server's line away and drew it again. The
     * portable cut is the same as the segmenter's for a line of spaced words,
     * so in the usual case nothing changes when the page hydrates. Where it is
     * not, it is finer, so a line split by word has pieces already on screen
     * merged rather than arriving a second time; split by character, a letter
     * that moves into another word's span is a new element and arrives again.
     * A tree that was never server-rendered is hydrated from its first render,
     * and only ever meets the segmenter.
     */
    const hydrated = useHydrated();
    const words = React.useMemo(
      () => (hydrated ? wordsOf(source, locale) : portableWordsOf(source)),
      [hydrated, source, locale]
    );

    /**
     * The characters of each word, and the space after it, when split by
     * character.
     *
     * A line may break between any two inline blocks, so a word cut into
     * character pieces could end one line and start the next. Each word's
     * pieces go in a span that does not wrap, and the space after it stays
     * outside, where the line can break.
     */
    const groups = React.useMemo(() => {
      if (by === 'word') {
        return null;
      }

      let start = 0;

      return words.map((word) => {
        const gap = /\s*$/.exec(word)?.[0] ?? '';
        const stem = word.slice(0, word.length - gap.length);
        const letters = hydrated ? graphemesOf(stem, locale) : portableGraphemesOf(stem);
        const group = { start, letters, gap };

        start += letters.length;

        return group;
      });
    }, [by, words, locale, hydrated]);

    const pieces = React.useMemo(
      () => (groups ? groups.flatMap((group) => group.letters) : words),
      [groups, words]
    );

    // Read through the same table the `transition` prop reads, so an effect
    // named here and an effect named anywhere else in the library are one thing.
    const parts = transitionParts({
      type: effect,
      duration,
      delay,
      easing,
      repeat: cycles,
      alternate,
      from,
      distance,
      scale,
      angle,
      side,
      timeline,
      range
    });

    const animated = staggerChildren(
      pieces.map((piece, index) => (
        // `pre` rather than `pre-wrap`: the piece is one box, so there is
        // nothing inside it to wrap, and the trailing space has to survive.
        <span
          key={index}
          data-text={piece}
          className="inline-block whitespace-pre before:content-[attr(data-text)]"
        />
      )),
      `${animBaseClass} ${animationClasses[effect]}`,
      parts.slots,
      {
        stagger,
        durationStep,
        reverse,
        floor: effect === 'blink' ? MIN_BLINK_DURATION : 0
      }
    );

    const line = groups
      ? groups.map((group, index) => (
          <React.Fragment key={index}>
            {group.letters.length > 0 ? (
              <span className="whitespace-nowrap">
                {animated.slice(group.start, group.start + group.letters.length)}
              </span>
            ) : null}
            {/* Drawn like the pieces, and still where the line breaks: generated
                content lays out as text does, so the space collapses and wraps
                as the text node it replaces did. */}
            {group.gap ? (
              <span data-text={group.gap} className="before:content-[attr(data-text)]" />
            ) : null}
          </React.Fragment>
        ))
      : animated;

    return useRender({
      render: render ?? <span />,
      ref: [ref, run.ref],
      props: {
        ...props,
        className,
        // Only the play state lives on the root. Every other slot is per piece,
        // because the delay is what the whole effect is made of.
        style: { '--n-anim-state': state, ...style } as React.CSSProperties,
        ...run.handlers,
        'data-neba-animation': 'split',
        'data-state': state,
        children: (
          <>
            <span className={cx(srOnlyClasses)}>{source}</span>
            <span aria-hidden="true">{line}</span>
          </>
        )
      }
    });
  }
);
