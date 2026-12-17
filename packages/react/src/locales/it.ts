/**
 * Italian.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, it } from 'neba/locales';
 *
 * registerMessages('it', it);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const it: NebaLocale = {
  action: {
    close: 'Chiudi',
    dismiss: 'Ignora',
    clear: 'Cancella',
    remove: 'Rimuovi',
    removeLabel: 'Rimuovi {label}'
  },
  confirm: {
    confirm: 'Conferma',
    cancel: 'Annulla'
  },
  link: { newTab: '(si apre in una nuova scheda)' },
  spoiler: {
    reveal: 'Mostra',
    hide: 'Nascondi',
    notice: 'Può contenere spoiler'
  },
  chat: {
    sending: 'Invio in corso',
    sent: 'Inviato',
    delivered: 'Consegnato',
    read: 'Letto',
    failed: 'Non inviato',
    typing: 'Sta scrivendo…'
  },
  empty: { title: 'Non c’è nulla' },
  table: {
    search: 'Cerca',
    selectAll: 'Seleziona tutte le righe',
    selectRow: 'Seleziona riga',
    rowsPerPage: 'Righe per pagina',
    range: '{start}–{end} di {total}',
    selected: '{count} selezionate',
    empty: 'Nessun dato',
    exportCsv: 'Esporta CSV',
    noGroup: 'Senza gruppo',
    resizeColumn: 'Ridimensiona {column}',
    sortAscending: 'ordinamento {order}, crescente',
    sortDescending: 'ordinamento {order}, decrescente'
  },
  color: {
    area: 'Saturazione e luminosità',
    areaValue: 'Saturazione {saturation}, luminosità {brightness}',
    hue: 'Tonalità',
    alpha: 'Opacità',
    value: 'Valore del colore',
    swatches: 'Colori predefiniti',
    clear: 'Cancella',
    empty: 'Scegli un colore'
  },
  rating: {
    label: 'Valutazione',
    value: '{value} su {max}',
    empty: 'Nessuna valutazione'
  },
  slider: {
    rangeStart: "{value} inizio dell'intervallo",
    rangeEnd: "{value} fine dell'intervallo"
  },
  number: {
    increase: 'Aumenta',
    decrease: 'Diminuisci'
  },
  pagination: {
    label: 'Impaginazione',
    page: 'Pagina {page}',
    status: 'Pagina {page} di {total}',
    previous: 'Pagina precedente',
    next: 'Pagina successiva',
    first: 'Prima pagina',
    last: 'Ultima pagina'
  },
  carousel: {
    label: 'Carosello',
    slide: 'Diapositiva {index} di {total}',
    previous: 'Diapositiva precedente',
    next: 'Diapositiva successiva',
    pause: 'Metti in pausa la presentazione',
    play: 'Riproduci la presentazione'
  },
  picker: {
    previousMonth: 'Mese precedente',
    nextMonth: 'Mese successivo',
    previousYear: 'Anno precedente',
    nextYear: 'Anno successivo',
    previousYears: 'Anni precedenti',
    nextYears: 'Anni successivi',
    chooseMonth: 'Scegli un mese',
    chooseYear: 'Scegli un anno',
    today: 'Oggi',
    thisMonth: 'Questo mese',
    thisYear: "Quest'anno",
    now: 'Adesso',
    clear: 'Cancella',
    done: 'Fatto',
    hour: 'Ora',
    minute: 'Minuto',
    second: 'Secondo',
    meridiem: 'AM/PM',
    start: 'Inizio',
    end: 'Fine'
  },
  gallery: {
    label: 'Galleria',
    item: 'Immagine {index} di {total}',
    previous: 'Immagine precedente',
    next: 'Immagine successiva'
  },
  image: { unavailable: 'Immagine non disponibile', preview: 'Ingrandisci immagine' },
  chart: {
    label: 'Grafico',
    size: 'Dimensione',
    title: 'Etichetta',
    start: 'Inizio',
    end: 'Fine',
    summary: 'Punti dati: {count}. Intervallo: da {min} a {max}.',
    summarySecondary: 'Sull’asse secondario, punti dati: {count}. Intervallo: da {min} a {max}.',
    exportCsv: 'Esporta CSV',
    exportNamed: 'Esporta {name} come CSV'
  },
  panes: { handle: 'Ridimensiona i riquadri' },
  scroll: { label: 'Contenuto scorrevole', previous: 'Scorri indietro', next: 'Scorri avanti' },
  breadcrumb: {
    label: 'Percorso di navigazione',
    expand: 'Mostra i passaggi nascosti'
  },
  anchor: { label: 'In questa pagina' },
  transfer: {
    source: 'Disponibili',
    target: 'Selezionati',
    toTarget: 'Sposta tra i selezionati',
    toSource: 'Riporta tra i disponibili',
    search: 'Cerca',
    selectAll: 'Seleziona tutto',
    empty: 'Nessun elemento',
    moved: 'Spostati in {list}: {count}'
  },
  command: {
    label: 'Tavolozza comandi',
    search: 'Digita un comando o cerca…',
    empty: 'Nessun comando trovato'
  },
  combobox: {
    empty: 'Nessun risultato',
    remove: 'Rimuovi {label}',
    add: 'Aggiungi «{label}»',
    open: 'Apri',
    search: 'Cerca'
  },
  toast: {
    label: 'Notifiche'
  },
  overlay: {
    label: 'Caricamento'
  },
  window: {
    minimize: 'Riduci a icona',
    maximize: 'Ingrandisci',
    restore: 'Ripristina',
    resize: 'Ridimensiona la finestra',
    resizeHint: 'Usa i tasti freccia per ridimensionare la finestra'
  },
  layout: {
    skipToContent: 'Vai al contenuto',
    sidebar: 'Barra laterale',
    openSidebar: 'Apri barra laterale',
    closeSidebar: 'Chiudi barra laterale',
    resizeSidebar: 'Ridimensiona barra laterale'
  },
  code: {
    code: 'Codice',
    copy: 'Copia',
    copied: 'Copiato',
    copyFailed: 'Impossibile copiare',
    raw: 'Grezzo',
    prompt: 'Prompt'
  },
  steps: {
    previous: 'Indietro',
    next: 'Avanti',
    done: 'Fatto',
    skip: 'Salta',
    restart: 'Ricomincia',
    completed: 'Tutti i passaggi completati',
    steps: 'Passaggi',
    position: '{index} di {total}',
    step: 'Passaggio {index}: {title}'
  },
  otp: {
    slot: 'Carattere {index} di {total}'
  },
  file: {
    title: 'Trascina qui i file o fai clic per sfogliare',
    remove: 'Rimuovi {name}'
  },
  timeline: {
    complete: 'Completato',
    upcoming: 'In arrivo'
  },
  run: {
    pending: 'In attesa',
    running: 'In corso',
    success: 'Completato',
    error: 'Non riuscito'
  },
  tool: {
    arguments: 'Argomenti',
    result: 'Risultato'
  },
  approval: {
    request: 'Serve un permesso',
    answered: 'Risposto',
    low: 'Rischio basso',
    medium: 'Rischio medio',
    high: 'Rischio alto'
  },
  reasoning: {
    thinking: 'Sta ragionando…',
    thought: 'Ha ragionato per {duration}',
    done: 'Ragionamento concluso'
  },
  context: {
    label: 'Contesto',
    input: 'Ingresso',
    output: 'Uscita',
    reasoning: 'Ragionamento',
    cached: 'In cache',
    cost: 'Costo stimato',
    usage: '{used} su {max}'
  },
  sources: {
    title: 'Fonti',
    citation: 'Fonte {index}'
  },
  prompt: {
    send: 'Invia',
    stop: 'Interrompi',
    drop: 'Trascina qui i file per allegarli'
  }
};
