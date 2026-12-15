import * as React from 'react';
import type { NebaColor } from '../types.js';

/**
 * The glyphs more than one component draws.
 *
 * All of them are 16×16 with a 1.5px stroke and no fill except where a dot is
 * meant to read as solid, and none of them carries a size: `iconClasses` in
 * `styles.ts` sizes every icon in `em`, so one drawing serves every step of the
 * scale.
 *
 * They live here rather than in the components for the ordinary reason — the ×
 * on a Chip, an Alert, a Dialog and a Toast is one × — and for one that matters
 * more: the severity set is a piece of the design language. An alert that says
 * "this went wrong" only in red says it only to some readers, so the shape has
 * to carry the meaning too, and that only holds if every component uses the
 * same shape for the same family.
 */

export function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m4.5 4.5 7 7m0-7-7 7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The disclosure chevron, drawn pointing **down**.
 *
 * One drawing for every direction: a Select's trigger, an Accordion's header, a
 * submenu's arrow and a Pagination's steppers all want the same wedge turned a
 * different way, and turning it is the one allowance the no-transform rule
 * makes — a glyph has no text in it to resample.
 */
export function ChevronIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m4.5 6.5 3.5 3.5 3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The tick inside a box: a Checkbox's, and the box a `checkbox` Select row
 * draws. Heavier than `CheckIcon`, since it is drawn at 70% of an 18px box
 * rather than at a glyph's size, and normalised with `pathLength` so a single
 * `stroke-dasharray` can draw it along its length without measuring it.
 */
export function CheckMark() {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="size-full">
      <path
        d="M2 6.2 4.6 8.8 10 3.4"
        pathLength="1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The tick: a chosen option, a ticked menu item. */
export function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m3.5 8.5 3 3 6-6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The two steppers, and the `+` that offers a value the list does not have.
 *
 * They are a pair and stay one: a minus drawn to a different weight from the
 * plus beside it reads as two toolkits in one control. NumberField draws both;
 * Combobox draws the plus on its "add this" row.
 */
export function MinusIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The two trend arrows a comparison draws.
 *
 * A pair, and they stay one: an arrow that rises at a different angle from the
 * one that falls beside it reads as two toolkits in one report. Statistic draws
 * both, and reaches for `MinusIcon` above when a figure has not moved — the
 * third state of a comparison is genuinely the absence of an arrow.
 *
 * The shape carries the meaning for the same reason the severity set does: a
 * delta that says "down" only in red says it only to some readers.
 */
export function TrendUpIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 11 6.5 7.5 9 10l4-4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 6h3.5v3.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrendDownIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 5 6.5 8.5 9 6l4 4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 10h3.5V6.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The two glyphs a picker's trigger wears.
 *
 * They are a pair in the same sense the steppers are: a DateTimePicker draws
 * only the calendar, because a control cannot say two things at once and the
 * date is the part you scan for. Drawn on the same 16×16 grid at the same
 * weight, so a row of a DatePicker and a TimePicker does not look like two
 * icon sets pushed together.
 */
export function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="3.25"
        width="12"
        height="10.75"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M2 6.75h12" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5.25 1.75v2.5M10.75 1.75v2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 4.5V8l2.4 1.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The arrow between the two ends of a range.
 *
 * Drawn pointing right and turned under RTL by the component, for the same
 * reason the chevron is: it is a glyph, and there is no text in it to resample.
 */
export function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8h10m-3.5-3.5L13 8l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The two marks a link wears.
 *
 * A pair for the same reason the steppers are: they answer the same question —
 * "where does this go" — and a chain drawn at one weight beside an arrow drawn
 * at another reads as two icon sets in one paragraph. The chain says "this is a
 * link", the arrow leaving its box says "and it leaves this page", which is the
 * one thing about a link that is invisible until it has already happened.
 *
 * TextLink draws whichever one matches its `newTab`; a ChatBubble's link
 * preview draws the chain beside the site it points at.
 */
export function LinkIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M6.5 9.5a2.75 2.75 0 0 0 4 .25l1.75-1.75a2.75 2.75 0 0 0-3.9-3.9L7.75 5.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M9.5 6.5a2.75 2.75 0 0 0-4-.25L3.75 8a2.75 2.75 0 0 0 3.9 3.9l.6-.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ExternalLinkIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M12.75 9.25v2.5a1.5 1.5 0 0 1-1.5 1.5h-7a1.5 1.5 0 0 1-1.5-1.5v-7a1.5 1.5 0 0 1 1.5-1.5h2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M9.5 2.75h3.75V6.5M7.25 8.75l5.75-5.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The two sheets of a copy, and the angle brackets of a raw view.
 *
 * A pair for the steppers' reason: they sit next to each other in a CodeBlock's
 * toolbar and nowhere else, so a copy drawn at one weight beside brackets drawn
 * at another reads as two toolkits in one bar. The copy is the back sheet
 * showing behind the front one, which is the shape every editor has used for
 * long enough that it needs no label; the brackets are the mark for "show me
 * what is actually there".
 */
export function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect
        x="5.75"
        y="5.75"
        width="7.5"
        height="7.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M10.25 3.6a1.85 1.85 0 0 0-1.5-.85h-4a2 2 0 0 0-2 2v4c0 .62.28 1.17.72 1.54"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CodeIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M5.75 4.5 2.5 8l3.25 3.5m4.5-7L13.5 8l-3.25 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The arrow that comes back round to where it started.
 *
 * Not the chevron turned, and not two arrows chasing each other: this one means
 * "from the beginning", which is a different act from "again". HowToSteps draws
 * it on the button under a finished guide.
 */
export function RestartIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M13 8a5 5 0 1 1-1.6-3.67"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13.25 2.25v3h-3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Stop and start, as the pair a rotation control switches between.
 *
 * Drawn as solids rather than as outlines, and at the same optical weight as
 * each other: they sit in one button that swaps between them, so a pair that
 * did not match in weight would read as the button changing size. The triangle
 * is inset a little further than the bars because a shape that tapers to a
 * point looks larger than a rectangle covering the same box.
 */
export function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4" y="3" width="2.75" height="10" rx="1" />
      <rect x="9.25" y="3" width="2.75" height="10" rx="1" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M5.5 3.6a1 1 0 0 1 1.53-.85l6.1 3.9a1.2 1.2 0 0 1 0 2.02l-6.1 3.9a1 1 0 0 1-1.53-.85V3.6Z" />
    </svg>
  );
}

/**
 * The three dots that stand for what has been left out.
 *
 * Drawn rather than typed: `…` is a single glyph whose dots are spaced by
 * whatever font the page happens to load, and it sits on the baseline rather
 * than in the middle of the row it is standing in for. Breadcrumb draws it on
 * the button that opens the collapsed middle of a trail.
 */
export function EllipsisIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.15" fill="currentColor" />
      <circle cx="8" cy="8" r="1.15" fill="currentColor" />
      <circle cx="12.5" cy="8" r="1.15" fill="currentColor" />
    </svg>
  );
}

/**
 * The star a Rating is drawn out of, as one path used twice.
 *
 * Two components rather than one with a prop, and one geometry rather than two
 * drawings, because the empty star and the filled one are laid *on top of each
 * other*: a Rating shows a fraction by clipping the filled copy to a percentage
 * of the width, and a half star only lands on the outline if the two shapes are
 * congruent to the pixel. Two hand-drawn stars would be half a pixel apart at
 * some size, and that shows up as a shadow along one edge of every star.
 *
 * The points are a regular five-pointed star about (8, 8) — outer radius 6.6,
 * inner 2.9 — with round joins, which is what keeps the stroked copy inside the
 * 16×16 box that every other glyph here is drawn in.
 */
const starPath =
  'M8 1.4 9.71 5.65 14.28 5.96 10.76 8.9 11.88 13.34 8 10.9 4.12 13.34 5.24 8.9 1.72 5.96 6.29 5.65Z';

export function StarIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={starPath} fill="currentColor" stroke="currentColor" strokeLinejoin="round" />
    </svg>
  );
}

export function StarOutlineIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={starPath} stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The ring a control that is working draws in place of its own start icon.
 *
 * Two components draw it, and it is here rather than in either of them because
 * a Button that is submitting and a TextField that is checking what was typed
 * have to read as the same object in motion — the same ring at the same weight
 * turning at the same rate. Two drawings would be two objects, and the second
 * one would drift the first time either was touched.
 *
 * The arc is a quarter of the circle behind it, and both are stroked at 2 rather
 * than the 1.5 every other glyph here uses: a ring that turns is read as a
 * shape rather than as a line, and at 1.5 it reads as a smudge.
 *
 * It turns on `.neba-ring-spin`, the rate an indeterminate ProgressCircular
 * turns at, which a reduced-motion preference slows rather than stops.
 */
export function SpinnerIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="neba-ring-spin">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path
        d="M14.5 8A6.5 6.5 0 0 0 8 1.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The filled dot: the chosen one of a set, where a tick would say "and". */
export function DotIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="3.25" fill="currentColor" />
    </svg>
  );
}

/**
 * The empty ring: something that has not started.
 *
 * The third member of the set a run status is drawn with — a hollow ring, a
 * turning ring, a tick in a circle, a cross in a circle — so `pending`,
 * `running`, `success` and `error` are four shapes at one diameter rather than
 * four colours of one shape. A reader who cannot tell the colours apart still
 * has four marks.
 */
export function CircleIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="2 2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The neutral note: a circled `i` without the serif problem an `i` has at 16px. */
export function NoteIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7.25v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="4.9" r="0.85" fill="currentColor" />
    </svg>
  );
}

/** The tick in a circle: the one that went through. */
export function SuccessIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="m5.25 8.25 1.9 1.9 3.6-3.9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The triangle: the one that needs looking at before it goes wrong. */
export function WarningIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M7.13 2.6 1.9 11.7a1 1 0 0 0 .87 1.5h10.46a1 1 0 0 0 .87-1.5L8.87 2.6a1 1 0 0 0-1.74 0Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8 6.1v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11.2" r="0.85" fill="currentColor" />
    </svg>
  );
}

/** The cross in a circle: the one that did not. */
export function DangerIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="m5.9 5.9 4.2 4.2m0-4.2-4.2 4.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * One drawing per colour family.
 *
 * `primary` and `secondary` have no severity to draw, so they take the note the
 * informational one uses — four shapes for six families, because the three
 * that mean something are the three worth telling apart, and everything else
 * shares the note.
 *
 * A function rather than a `Record` of elements, for the reason the tables in
 * `i18n.ts` are one per namespace: a bundler drops an unused function and it
 * cannot drop a key out of an object literal, so a ChatBubble that draws only
 * the failed mark would otherwise carry all four drawings. The ones that pick
 * by a `color` prop call this and keep them all, which is what they need; the
 * one that wants a single mark imports that mark. It also stops six React
 * elements being built at import time for a page that may draw none of them.
 */
export function severityIcon(color: NebaColor): React.ReactElement {
  switch (color) {
    case 'success':
      return <SuccessIcon />;
    case 'warning':
      return <WarningIcon />;
    case 'danger':
      return <DangerIcon />;
    default:
      return <NoteIcon />;
  }
}
