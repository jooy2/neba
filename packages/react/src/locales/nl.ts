/**
 * Dutch.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, nl } from 'neba/locales';
 *
 * registerMessages('nl', nl);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const nl: NebaLocale = {
  action: {
    close: 'Sluiten',
    dismiss: 'Negeren',
    clear: 'Wissen',
    remove: 'Verwijderen',
    removeLabel: '{label} verwijderen'
  },
  confirm: {
    confirm: 'Bevestigen',
    cancel: 'Annuleren'
  },
  link: { newTab: '(opent in een nieuw tabblad)' },
  spoiler: {
    reveal: 'Tonen',
    hide: 'Verbergen',
    notice: 'Kan spoilers bevatten'
  },
  chat: {
    sending: 'Wordt verzonden',
    sent: 'Verzonden',
    delivered: 'Afgeleverd',
    read: 'Gelezen',
    failed: 'Niet verzonden',
    typing: 'Aan het typen…'
  },
  empty: { title: 'Hier is niets' },
  table: {
    search: 'Zoeken',
    selectAll: 'Alle rijen selecteren',
    selectRow: 'Rij selecteren',
    rowsPerPage: 'Rijen per pagina',
    range: '{start}–{end} van {total}',
    selected: '{count} geselecteerd',
    empty: 'Geen gegevens',
    exportCsv: 'CSV exporteren',
    noGroup: 'Geen groep',
    resizeColumn: 'Breedte van {column} aanpassen',
    sortAscending: 'sortering {order}, oplopend',
    sortDescending: 'sortering {order}, aflopend'
  },
  color: {
    area: 'Verzadiging en helderheid',
    areaValue: 'Verzadiging {saturation}, helderheid {brightness}',
    hue: 'Kleurtoon',
    alpha: 'Dekking',
    value: 'Kleurwaarde',
    swatches: 'Vooraf ingestelde kleuren',
    clear: 'Wissen',
    empty: 'Kies een kleur'
  },
  rating: {
    label: 'Beoordeling',
    value: '{value} van {max}',
    empty: 'Geen beoordeling'
  },
  slider: {
    rangeStart: '{value} begin van bereik',
    rangeEnd: '{value} einde van bereik'
  },
  number: {
    increase: 'Verhogen',
    decrease: 'Verlagen'
  },
  pagination: {
    label: 'Paginering',
    page: 'Pagina {page}',
    status: 'Pagina {page} van {total}',
    previous: 'Vorige pagina',
    next: 'Volgende pagina',
    first: 'Eerste pagina',
    last: 'Laatste pagina'
  },
  carousel: {
    label: 'Carrousel',
    slide: 'Dia {index} van {total}',
    previous: 'Vorige dia',
    next: 'Volgende dia',
    pause: 'Diavoorstelling pauzeren',
    play: 'Diavoorstelling afspelen'
  },
  picker: {
    previousMonth: 'Vorige maand',
    nextMonth: 'Volgende maand',
    previousYear: 'Vorig jaar',
    nextYear: 'Volgend jaar',
    previousYears: 'Vorige jaren',
    nextYears: 'Volgende jaren',
    chooseMonth: 'Kies een maand',
    chooseYear: 'Kies een jaar',
    today: 'Vandaag',
    thisMonth: 'Deze maand',
    thisYear: 'Dit jaar',
    now: 'Nu',
    clear: 'Wissen',
    done: 'Klaar',
    hour: 'Uur',
    minute: 'Minuut',
    second: 'Seconde',
    meridiem: 'AM/PM',
    start: 'Begin',
    end: 'Einde'
  },
  gallery: {
    label: 'Galerij',
    item: 'Afbeelding {index} van {total}',
    previous: 'Vorige afbeelding',
    next: 'Volgende afbeelding'
  },
  image: { unavailable: 'Afbeelding niet beschikbaar', preview: 'Afbeelding vergroten' },
  chart: {
    label: 'Grafiek',
    size: 'Grootte',
    title: 'Label',
    start: 'Begin',
    end: 'Einde',
    summary: 'Datapunten: {count}. Bereik: {min} tot {max}.',
    summarySecondary: 'Op de tweede as datapunten: {count}. Bereik: {min} tot {max}.',
    exportCsv: 'CSV exporteren',
    exportNamed: '{name} als CSV exporteren'
  },
  panes: { handle: 'Grootte van deelvensters wijzigen' },
  scroll: { label: 'Scrollbare inhoud', previous: 'Terugscrollen', next: 'Vooruitscrollen' },
  breadcrumb: {
    label: 'Kruimelpad',
    expand: 'Verborgen stappen tonen'
  },
  anchor: { label: 'Op deze pagina' },
  transfer: {
    source: 'Beschikbaar',
    target: 'Geselecteerd',
    toTarget: 'Naar geselecteerd verplaatsen',
    toSource: 'Terug naar beschikbaar',
    search: 'Zoeken',
    selectAll: 'Alles selecteren',
    empty: 'Niets aanwezig',
    moved: 'Verplaatst naar {list}: {count}'
  },
  command: {
    label: 'Opdrachtenpalet',
    search: 'Typ een opdracht of zoek…',
    empty: 'Geen opdrachten gevonden'
  },
  combobox: {
    empty: 'Geen resultaten',
    remove: '{label} verwijderen',
    add: '‘{label}’ toevoegen',
    open: 'Openen',
    search: 'Zoeken'
  },
  toast: {
    label: 'Meldingen'
  },
  overlay: {
    label: 'Bezig met laden'
  },
  window: {
    minimize: 'Minimaliseren',
    maximize: 'Maximaliseren',
    restore: 'Vorig formaat',
    resize: 'Venstergrootte wijzigen',
    resizeHint: 'Gebruik de pijltoetsen om het venster van grootte te veranderen'
  },
  layout: {
    skipToContent: 'Naar inhoud springen',
    sidebar: 'Zijbalk',
    openSidebar: 'Zijbalk openen',
    closeSidebar: 'Zijbalk sluiten',
    resizeSidebar: 'Zijbalk vergroten of verkleinen'
  },
  code: {
    code: 'Code',
    copy: 'Kopiëren',
    copied: 'Gekopieerd',
    copyFailed: 'Kopiëren mislukt',
    raw: 'Onopgemaakt',
    prompt: 'Prompt'
  },
  steps: {
    previous: 'Vorige',
    next: 'Volgende',
    done: 'Klaar',
    skip: 'Overslaan',
    restart: 'Opnieuw beginnen',
    completed: 'Alle stappen voltooid',
    steps: 'Stappen',
    position: '{index} van {total}',
    step: 'Stap {index}: {title}'
  },
  otp: {
    slot: 'Teken {index} van {total}'
  },
  file: {
    title: 'Sleep bestanden hierheen of klik om te bladeren',
    remove: '{name} verwijderen'
  },
  timeline: {
    complete: 'Voltooid',
    upcoming: 'Gepland'
  },
  run: {
    pending: 'Wacht',
    running: 'Bezig',
    success: 'Klaar',
    error: 'Mislukt'
  },
  tool: {
    arguments: 'Argumenten',
    result: 'Resultaat'
  },
  approval: {
    request: 'Toestemming nodig',
    answered: 'Beantwoord',
    low: 'Laag risico',
    medium: 'Gemiddeld risico',
    high: 'Hoog risico'
  },
  reasoning: {
    thinking: 'Denkt na…',
    thought: '{duration} nagedacht',
    done: 'Klaar met nadenken'
  },
  context: {
    label: 'Context',
    input: 'Invoer',
    output: 'Uitvoer',
    reasoning: 'Redenering',
    cached: 'Gecachet',
    cost: 'Geschatte kosten',
    usage: '{used} van {max}'
  },
  sources: {
    title: 'Bronnen',
    citation: 'Bron {index}'
  },
  prompt: {
    send: 'Versturen',
    stop: 'Stoppen',
    drop: 'Sleep bestanden hierheen om ze toe te voegen'
  }
};
