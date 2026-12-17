/**
 * German.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, de } from 'neba/locales';
 *
 * registerMessages('de', de);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const de: NebaLocale = {
  action: {
    close: 'Schließen',
    dismiss: 'Ausblenden',
    clear: 'Löschen',
    remove: 'Entfernen',
    removeLabel: '{label} entfernen'
  },
  confirm: {
    confirm: 'Bestätigen',
    cancel: 'Abbrechen'
  },
  link: { newTab: '(wird in einem neuen Tab geöffnet)' },
  spoiler: {
    reveal: 'Anzeigen',
    hide: 'Ausblenden',
    notice: 'Kann Spoiler enthalten'
  },
  chat: {
    sending: 'Wird gesendet',
    sent: 'Gesendet',
    delivered: 'Zugestellt',
    read: 'Gelesen',
    failed: 'Nicht gesendet',
    typing: 'Schreibt…'
  },
  empty: { title: 'Nichts vorhanden' },
  table: {
    search: 'Suchen',
    selectAll: 'Alle Zeilen auswählen',
    selectRow: 'Zeile auswählen',
    rowsPerPage: 'Zeilen pro Seite',
    range: '{start}–{end} von {total}',
    selected: '{count} ausgewählt',
    empty: 'Keine Daten',
    exportCsv: 'CSV exportieren',
    noGroup: 'Ohne Gruppe',
    resizeColumn: 'Breite von {column} ändern',
    sortAscending: 'Sortierung {order}, aufsteigend',
    sortDescending: 'Sortierung {order}, absteigend'
  },
  color: {
    area: 'Sättigung und Helligkeit',
    areaValue: 'Sättigung {saturation}, Helligkeit {brightness}',
    hue: 'Farbton',
    alpha: 'Deckkraft',
    value: 'Farbwert',
    swatches: 'Vorgegebene Farben',
    clear: 'Löschen',
    empty: 'Farbe auswählen'
  },
  rating: {
    label: 'Bewertung',
    value: '{value} von {max}',
    empty: 'Keine Bewertung'
  },
  slider: {
    rangeStart: '{value} Bereichsanfang',
    rangeEnd: '{value} Bereichsende'
  },
  number: {
    increase: 'Erhöhen',
    decrease: 'Verringern'
  },
  pagination: {
    label: 'Seitennavigation',
    page: 'Seite {page}',
    status: 'Seite {page} von {total}',
    previous: 'Vorherige Seite',
    next: 'Nächste Seite',
    first: 'Erste Seite',
    last: 'Letzte Seite'
  },
  carousel: {
    label: 'Karussell',
    slide: 'Folie {index} von {total}',
    previous: 'Vorherige Folie',
    next: 'Nächste Folie',
    pause: 'Diashow anhalten',
    play: 'Diashow abspielen'
  },
  picker: {
    previousMonth: 'Vorheriger Monat',
    nextMonth: 'Nächster Monat',
    previousYear: 'Vorheriges Jahr',
    nextYear: 'Nächstes Jahr',
    previousYears: 'Vorherige Jahre',
    nextYears: 'Nächste Jahre',
    chooseMonth: 'Monat wählen',
    chooseYear: 'Jahr wählen',
    today: 'Heute',
    thisMonth: 'Dieser Monat',
    thisYear: 'Dieses Jahr',
    now: 'Jetzt',
    clear: 'Löschen',
    done: 'Fertig',
    hour: 'Stunde',
    minute: 'Minute',
    second: 'Sekunde',
    meridiem: 'AM/PM',
    start: 'Beginn',
    end: 'Ende'
  },
  gallery: {
    label: 'Galerie',
    item: 'Bild {index} von {total}',
    previous: 'Vorheriges Bild',
    next: 'Nächstes Bild'
  },
  image: { unavailable: 'Bild nicht verfügbar', preview: 'Bild vergrößern' },
  chart: {
    label: 'Diagramm',
    size: 'Größe',
    title: 'Bezeichnung',
    start: 'Beginn',
    end: 'Ende',
    summary: 'Datenpunkte: {count}. Bereich: {min} bis {max}.',
    summarySecondary: 'Auf der zweiten Achse Datenpunkte: {count}. Bereich: {min} bis {max}.',
    exportCsv: 'CSV exportieren',
    exportNamed: '{name} als CSV exportieren'
  },
  panes: { handle: 'Größe der Bereiche ändern' },
  scroll: { label: 'Scrollbarer Inhalt', previous: 'Zurückscrollen', next: 'Weiterscrollen' },
  breadcrumb: {
    label: 'Breadcrumb-Navigation',
    expand: 'Ausgeblendete Schritte anzeigen'
  },
  anchor: { label: 'Auf dieser Seite' },
  transfer: {
    source: 'Verfügbar',
    target: 'Ausgewählt',
    toTarget: 'Zu Ausgewählt verschieben',
    toSource: 'Zurück zu Verfügbar',
    search: 'Suchen',
    selectAll: 'Alle auswählen',
    empty: 'Nichts vorhanden',
    moved: 'Nach {list} verschoben: {count}'
  },
  command: {
    label: 'Befehlspalette',
    search: 'Befehl eingeben oder suchen…',
    empty: 'Keine Befehle gefunden'
  },
  combobox: {
    empty: 'Keine Treffer',
    remove: '{label} entfernen',
    add: '„{label}“ hinzufügen',
    open: 'Öffnen',
    search: 'Suchen'
  },
  toast: {
    label: 'Benachrichtigungen'
  },
  overlay: {
    label: 'Wird geladen'
  },
  window: {
    minimize: 'Minimieren',
    maximize: 'Maximieren',
    restore: 'Wiederherstellen',
    resize: 'Fenstergröße ändern',
    resizeHint: 'Mit den Pfeiltasten die Fenstergröße ändern'
  },
  layout: {
    skipToContent: 'Zum Inhalt springen',
    sidebar: 'Seitenleiste',
    openSidebar: 'Seitenleiste öffnen',
    closeSidebar: 'Seitenleiste schließen',
    resizeSidebar: 'Seitenleiste anpassen'
  },
  code: {
    code: 'Code',
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyFailed: 'Kopieren nicht möglich',
    raw: 'Unformatiert',
    prompt: 'Eingabeaufforderung'
  },
  steps: {
    previous: 'Zurück',
    next: 'Weiter',
    done: 'Fertig',
    skip: 'Überspringen',
    restart: 'Von vorn beginnen',
    completed: 'Alle Schritte abgeschlossen',
    steps: 'Schritte',
    position: '{index} von {total}',
    step: 'Schritt {index}: {title}'
  },
  otp: {
    slot: 'Zeichen {index} von {total}'
  },
  file: {
    title: 'Dateien hier ablegen oder zum Durchsuchen klicken',
    remove: '{name} entfernen'
  },
  timeline: {
    complete: 'Abgeschlossen',
    upcoming: 'Ausstehend'
  },
  run: {
    pending: 'Wartet',
    running: 'Läuft',
    success: 'Fertig',
    error: 'Fehlgeschlagen'
  },
  tool: {
    arguments: 'Argumente',
    result: 'Ergebnis'
  },
  approval: {
    request: 'Berechtigung erforderlich',
    answered: 'Beantwortet',
    low: 'Geringes Risiko',
    medium: 'Mittleres Risiko',
    high: 'Hohes Risiko'
  },
  reasoning: {
    thinking: 'Denkt nach …',
    thought: '{duration} nachgedacht',
    done: 'Nachdenken beendet'
  },
  context: {
    label: 'Kontext',
    input: 'Eingabe',
    output: 'Ausgabe',
    reasoning: 'Denkprozess',
    cached: 'Zwischengespeichert',
    cost: 'Geschätzte Kosten',
    usage: '{used} von {max}'
  },
  sources: {
    title: 'Quellen',
    citation: 'Quelle {index}'
  },
  prompt: {
    send: 'Senden',
    stop: 'Stoppen',
    drop: 'Dateien hierher ziehen, um sie anzuhängen'
  }
};
