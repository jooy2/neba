/**
 * Polish.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, pl } from 'neba/locales';
 *
 * registerMessages('pl', pl);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const pl: NebaLocale = {
  action: {
    close: 'Zamknij',
    dismiss: 'Odrzuć',
    clear: 'Wyczyść',
    remove: 'Usuń',
    removeLabel: 'Usuń {label}'
  },
  confirm: {
    confirm: 'Potwierdź',
    cancel: 'Anuluj'
  },
  link: { newTab: '(otwiera się w nowej karcie)' },
  spoiler: {
    reveal: 'Pokaż',
    hide: 'Ukryj',
    notice: 'Może zawierać spoilery'
  },
  chat: {
    sending: 'Wysyłanie',
    sent: 'Wysłano',
    delivered: 'Dostarczono',
    read: 'Przeczytano',
    failed: 'Nie wysłano',
    typing: 'Pisze…'
  },
  empty: { title: 'Nic tu nie ma' },
  table: {
    search: 'Szukaj',
    selectAll: 'Zaznacz wszystkie wiersze',
    selectRow: 'Zaznacz wiersz',
    rowsPerPage: 'Wierszy na stronę',
    range: '{start}–{end} z {total}',
    selected: 'Zaznaczono: {count}',
    empty: 'Brak danych',
    exportCsv: 'Eksportuj CSV',
    noGroup: 'Bez grupy',
    resizeColumn: 'Zmień szerokość: {column}',
    sortAscending: 'sortowanie {order}, rosnąco',
    sortDescending: 'sortowanie {order}, malejąco'
  },
  color: {
    area: 'Nasycenie i jasność',
    areaValue: 'Nasycenie {saturation}, jasność {brightness}',
    hue: 'Barwa',
    alpha: 'Krycie',
    value: 'Wartość koloru',
    swatches: 'Kolory predefiniowane',
    clear: 'Wyczyść',
    empty: 'Wybierz kolor'
  },
  rating: {
    label: 'Ocena',
    value: '{value} z {max}',
    empty: 'Brak oceny'
  },
  slider: {
    rangeStart: '{value} początek zakresu',
    rangeEnd: '{value} koniec zakresu'
  },
  number: {
    increase: 'Zwiększ',
    decrease: 'Zmniejsz'
  },
  pagination: {
    label: 'Paginacja',
    page: 'Strona {page}',
    status: 'Strona {page} z {total}',
    previous: 'Poprzednia strona',
    next: 'Następna strona',
    first: 'Pierwsza strona',
    last: 'Ostatnia strona'
  },
  carousel: {
    label: 'Karuzela',
    slide: 'Slajd {index} z {total}',
    previous: 'Poprzedni slajd',
    next: 'Następny slajd',
    pause: 'Wstrzymaj pokaz slajdów',
    play: 'Odtwórz pokaz slajdów'
  },
  picker: {
    previousMonth: 'Poprzedni miesiąc',
    nextMonth: 'Następny miesiąc',
    previousYear: 'Poprzedni rok',
    nextYear: 'Następny rok',
    previousYears: 'Poprzednie lata',
    nextYears: 'Następne lata',
    chooseMonth: 'Wybierz miesiąc',
    chooseYear: 'Wybierz rok',
    today: 'Dzisiaj',
    thisMonth: 'Ten miesiąc',
    thisYear: 'Ten rok',
    now: 'Teraz',
    clear: 'Wyczyść',
    done: 'Gotowe',
    hour: 'Godzina',
    minute: 'Minuta',
    second: 'Sekunda',
    meridiem: 'AM/PM',
    start: 'Początek',
    end: 'Koniec'
  },
  gallery: {
    label: 'Galeria',
    item: 'Obraz {index} z {total}',
    previous: 'Poprzedni obraz',
    next: 'Następny obraz'
  },
  image: { unavailable: 'Obraz niedostępny', preview: 'Powiększ obraz' },
  chart: {
    label: 'Wykres',
    size: 'Rozmiar',
    title: 'Etykieta',
    start: 'Początek',
    end: 'Koniec',
    summary: 'Punkty danych: {count}. Zakres: od {min} do {max}.',
    summarySecondary: 'Na osi pomocniczej punkty danych: {count}. Zakres: od {min} do {max}.',
    exportCsv: 'Eksportuj CSV',
    exportNamed: 'Eksportuj dane „{name}” do CSV'
  },
  panes: { handle: 'Zmień rozmiar paneli' },
  scroll: { label: 'Przewijalna zawartość', previous: 'Przewiń wstecz', next: 'Przewiń dalej' },
  breadcrumb: {
    label: 'Ścieżka nawigacji',
    expand: 'Pokaż ukryte kroki'
  },
  anchor: { label: 'Na tej stronie' },
  transfer: {
    source: 'Dostępne',
    target: 'Wybrane',
    toTarget: 'Przenieś do wybranych',
    toSource: 'Przenieś do dostępnych',
    search: 'Szukaj',
    selectAll: 'Zaznacz wszystko',
    empty: 'Nic tu nie ma',
    moved: 'Przeniesiono do listy {list}: {count}'
  },
  command: {
    label: 'Paleta poleceń',
    search: 'Wpisz polecenie lub wyszukaj…',
    empty: 'Nie znaleziono poleceń'
  },
  combobox: {
    empty: 'Brak wyników',
    remove: 'Usuń {label}',
    add: 'Dodaj „{label}”',
    open: 'Otwórz',
    search: 'Szukaj'
  },
  toast: {
    label: 'Powiadomienia'
  },
  overlay: {
    label: 'Ładowanie'
  },
  window: {
    minimize: 'Minimalizuj',
    maximize: 'Maksymalizuj',
    restore: 'Przywróć',
    resize: 'Zmień rozmiar okna',
    resizeHint: 'Użyj klawiszy strzałek, aby zmienić rozmiar okna'
  },
  layout: {
    skipToContent: 'Przejdź do treści',
    sidebar: 'Panel boczny',
    openSidebar: 'Otwórz panel boczny',
    closeSidebar: 'Zamknij panel boczny',
    resizeSidebar: 'Zmień szerokość panelu bocznego'
  },
  code: {
    code: 'Kod',
    copy: 'Kopiuj',
    copied: 'Skopiowano',
    copyFailed: 'Nie udało się skopiować',
    raw: 'Surowy',
    prompt: 'Znak zachęty'
  },
  steps: {
    previous: 'Wstecz',
    next: 'Dalej',
    done: 'Gotowe',
    skip: 'Pomiń',
    restart: 'Zacznij od nowa',
    completed: 'Wszystkie kroki ukończone',
    steps: 'Kroki',
    position: '{index} z {total}',
    step: 'Krok {index}: {title}'
  },
  otp: {
    slot: 'Znak {index} z {total}'
  },
  file: {
    title: 'Upuść pliki tutaj lub kliknij, aby je wybrać',
    remove: 'Usuń {name}'
  },
  timeline: {
    complete: 'Ukończono',
    upcoming: 'Zaplanowano'
  },
  run: {
    pending: 'Oczekuje',
    running: 'W toku',
    success: 'Zakończone',
    error: 'Niepowodzenie'
  },
  tool: {
    arguments: 'Argumenty',
    result: 'Wynik'
  },
  approval: {
    request: 'Potrzebne uprawnienie',
    answered: 'Odpowiedziano',
    low: 'Niskie ryzyko',
    medium: 'Średnie ryzyko',
    high: 'Wysokie ryzyko'
  },
  reasoning: {
    thinking: 'Myśli…',
    thought: 'Myślał przez {duration}',
    done: 'Zakończył myślenie'
  },
  context: {
    label: 'Kontekst',
    input: 'Wejście',
    output: 'Wyjście',
    reasoning: 'Rozumowanie',
    cached: 'W pamięci',
    cost: 'Szacowany koszt',
    usage: '{used} z {max}'
  },
  sources: {
    title: 'Źródła',
    citation: 'Źródło {index}'
  },
  prompt: {
    send: 'Wyślij',
    stop: 'Zatrzymaj',
    drop: 'Upuść pliki tutaj, aby je załączyć'
  }
};
