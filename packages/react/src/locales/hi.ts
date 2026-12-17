/**
 * Hindi.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, hi } from 'neba/locales';
 *
 * registerMessages('hi', hi);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const hi: NebaLocale = {
  action: {
    close: 'बंद करें',
    dismiss: 'खारिज करें',
    clear: 'साफ़ करें',
    remove: 'हटाएँ',
    removeLabel: '{label} हटाएँ'
  },
  confirm: {
    confirm: 'पुष्टि करें',
    cancel: 'रद्द करें'
  },
  link: { newTab: '(नए टैब में खुलता है)' },
  spoiler: {
    reveal: 'दिखाएँ',
    hide: 'छिपाएँ',
    notice: 'इसमें स्पॉइलर हो सकते हैं'
  },
  chat: {
    sending: 'भेजा जा रहा है',
    sent: 'भेजा गया',
    delivered: 'डिलीवर हुआ',
    read: 'पढ़ा गया',
    failed: 'नहीं भेजा गया',
    typing: 'टाइप कर रहे हैं…'
  },
  empty: { title: 'यहाँ कुछ नहीं है' },
  table: {
    search: 'खोजें',
    selectAll: 'सभी पंक्तियाँ चुनें',
    selectRow: 'पंक्ति चुनें',
    rowsPerPage: 'प्रति पृष्ठ पंक्तियाँ',
    range: '{total} में से {start}–{end}',
    selected: '{count} चुनी गईं',
    empty: 'कोई डेटा नहीं',
    exportCsv: 'CSV निर्यात करें',
    noGroup: 'कोई समूह नहीं',
    resizeColumn: '{column} की चौड़ाई बदलें',
    sortAscending: 'क्रम {order}, आरोही',
    sortDescending: 'क्रम {order}, अवरोही'
  },
  color: {
    area: 'संतृप्ति और चमक',
    areaValue: 'संतृप्ति {saturation}, चमक {brightness}',
    hue: 'रंग',
    alpha: 'अपारदर्शिता',
    value: 'रंग मान',
    swatches: 'पूर्व निर्धारित रंग',
    clear: 'साफ़ करें',
    empty: 'एक रंग चुनें'
  },
  rating: {
    label: 'रेटिंग',
    value: '{max} में से {value}',
    empty: 'कोई रेटिंग नहीं'
  },
  slider: {
    rangeStart: '{value} सीमा की शुरुआत',
    rangeEnd: '{value} सीमा का अंत'
  },
  number: {
    increase: 'बढ़ाएँ',
    decrease: 'घटाएँ'
  },
  pagination: {
    label: 'पृष्ठ क्रमांकन',
    page: 'पृष्ठ {page}',
    status: '{total} में से पृष्ठ {page}',
    previous: 'पिछला पृष्ठ',
    next: 'अगला पृष्ठ',
    first: 'पहला पृष्ठ',
    last: 'अंतिम पृष्ठ'
  },
  carousel: {
    label: 'कैरोसेल',
    slide: '{total} में से स्लाइड {index}',
    previous: 'पिछली स्लाइड',
    next: 'अगली स्लाइड',
    pause: 'स्लाइड शो रोकें',
    play: 'स्लाइड शो चलाएँ'
  },
  picker: {
    previousMonth: 'पिछला महीना',
    nextMonth: 'अगला महीना',
    previousYear: 'पिछला वर्ष',
    nextYear: 'अगला वर्ष',
    previousYears: 'पिछले वर्ष',
    nextYears: 'अगले वर्ष',
    chooseMonth: 'महीना चुनें',
    chooseYear: 'वर्ष चुनें',
    today: 'आज',
    thisMonth: 'यह महीना',
    thisYear: 'यह वर्ष',
    now: 'अभी',
    clear: 'साफ़ करें',
    done: 'हो गया',
    hour: 'घंटा',
    minute: 'मिनट',
    second: 'सेकंड',
    meridiem: 'AM/PM',
    start: 'प्रारंभ',
    end: 'समाप्ति'
  },
  gallery: {
    label: 'गैलरी',
    item: '{total} में से छवि {index}',
    previous: 'पिछली छवि',
    next: 'अगली छवि'
  },
  image: { unavailable: 'छवि उपलब्ध नहीं है', preview: 'छवि बड़ी करें' },
  chart: {
    label: 'चार्ट',
    size: 'आकार',
    title: 'लेबल',
    start: 'शुरुआत',
    end: 'अंत',
    summary: 'डेटा बिंदु: {count}. सीमा: {min} से {max} तक।',
    summarySecondary: 'दूसरे अक्ष पर डेटा बिंदु: {count}. सीमा: {min} से {max} तक।',
    exportCsv: 'CSV निर्यात करें',
    exportNamed: '{name} को CSV के रूप में निर्यात करें'
  },
  panes: { handle: 'पैन का आकार बदलें' },
  scroll: {
    label: 'स्क्रॉल करने योग्य सामग्री',
    previous: 'पीछे स्क्रॉल करें',
    next: 'आगे स्क्रॉल करें'
  },
  breadcrumb: {
    label: 'ब्रेडक्रंब',
    expand: 'छिपे हुए चरण दिखाएँ'
  },
  anchor: { label: 'इस पृष्ठ पर' },
  transfer: {
    source: 'उपलब्ध',
    target: 'चयनित',
    toTarget: 'चयनित में ले जाएँ',
    toSource: 'उपलब्ध में वापस भेजें',
    search: 'खोजें',
    selectAll: 'सभी चुनें',
    empty: 'यहाँ कुछ नहीं है',
    moved: '{list} में ले जाए गए: {count}'
  },
  command: {
    label: 'कमांड पैलेट',
    search: 'कमांड लिखें या खोजें…',
    empty: 'कोई कमांड नहीं मिली'
  },
  combobox: {
    empty: 'कोई मिलान नहीं',
    remove: '{label} हटाएँ',
    add: '“{label}” जोड़ें',
    open: 'खोलें',
    search: 'खोजें'
  },
  toast: {
    label: 'सूचनाएँ'
  },
  overlay: {
    label: 'लोड हो रहा है'
  },
  window: {
    minimize: 'छोटा करें',
    maximize: 'बड़ा करें',
    restore: 'पुनर्स्थापित करें',
    resize: 'विंडो का आकार बदलें',
    resizeHint: 'विंडो का आकार बदलने के लिए तीर कुंजियों का उपयोग करें'
  },
  layout: {
    skipToContent: 'सामग्री पर जाएँ',
    sidebar: 'साइडबार',
    openSidebar: 'साइडबार खोलें',
    closeSidebar: 'साइडबार बंद करें',
    resizeSidebar: 'साइडबार का आकार बदलें'
  },
  code: {
    code: 'कोड',
    copy: 'कॉपी करें',
    copied: 'कॉपी हो गया',
    copyFailed: 'कॉपी नहीं हो सका',
    raw: 'मूल',
    prompt: 'प्रॉम्प्ट'
  },
  steps: {
    previous: 'पिछला',
    next: 'अगला',
    done: 'पूर्ण',
    skip: 'छोड़ें',
    restart: 'फिर से शुरू करें',
    completed: 'सभी चरण पूरे हुए',
    steps: 'चरण',
    position: '{total} में से {index}',
    step: 'चरण {index}: {title}'
  },
  otp: {
    slot: '{total} में से अक्षर {index}'
  },
  file: {
    title: 'फ़ाइलें यहाँ छोड़ें, या ब्राउज़ करने के लिए क्लिक करें',
    remove: '{name} हटाएँ'
  },
  timeline: {
    complete: 'पूरा हुआ',
    upcoming: 'आगामी'
  },
  run: {
    pending: 'प्रतीक्षारत',
    running: 'चल रहा है',
    success: 'पूर्ण',
    error: 'विफल'
  },
  tool: {
    arguments: 'आर्ग्युमेंट',
    result: 'परिणाम'
  },
  approval: {
    request: 'अनुमति चाहिए',
    answered: 'उत्तर दिया गया',
    low: 'कम जोखिम',
    medium: 'मध्यम जोखिम',
    high: 'उच्च जोखिम'
  },
  reasoning: {
    thinking: 'सोच रहा है…',
    thought: '{duration} तक सोचा',
    done: 'सोचना पूरा हुआ'
  },
  context: {
    label: 'कॉन्टेक्स्ट',
    input: 'इनपुट',
    output: 'आउटपुट',
    reasoning: 'तर्क',
    cached: 'कैश',
    cost: 'अनुमानित लागत',
    usage: '{max} में से {used}'
  },
  sources: {
    title: 'स्रोत',
    citation: 'स्रोत {index}'
  },
  prompt: {
    send: 'भेजें',
    stop: 'रोकें',
    drop: 'फ़ाइलें संलग्न करने के लिए यहाँ छोड़ें'
  }
};
