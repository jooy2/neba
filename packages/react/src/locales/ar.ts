/**
 * Arabic.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, ar } from 'neba/locales';
 *
 * registerMessages('ar', ar);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const ar: NebaLocale = {
  action: {
    close: 'إغلاق',
    dismiss: 'تجاهل',
    clear: 'مسح',
    remove: 'إزالة',
    removeLabel: 'إزالة {label}'
  },
  confirm: {
    confirm: 'تأكيد',
    cancel: 'إلغاء'
  },
  link: { newTab: '(يفتح في علامة تبويب جديدة)' },
  spoiler: {
    reveal: 'إظهار',
    hide: 'إخفاء',
    notice: 'قد يحتوي على حرق للأحداث'
  },
  chat: {
    sending: 'جارٍ الإرسال',
    sent: 'تم الإرسال',
    delivered: 'تم التسليم',
    read: 'تمت القراءة',
    failed: 'لم يتم الإرسال',
    typing: 'يكتب الآن…'
  },
  empty: { title: 'لا يوجد شيء هنا' },
  table: {
    search: 'بحث',
    selectAll: 'تحديد كل الصفوف',
    selectRow: 'تحديد الصف',
    rowsPerPage: 'صفوف لكل صفحة',
    range: '{start}–{end} من {total}',
    selected: 'تم تحديد {count}',
    empty: 'لا توجد بيانات',
    exportCsv: 'تصدير CSV',
    noGroup: 'بلا مجموعة',
    resizeColumn: 'تغيير عرض {column}',
    sortAscending: 'الترتيب {order}، تصاعدي',
    sortDescending: 'الترتيب {order}، تنازلي'
  },
  color: {
    area: 'التشبع والسطوع',
    areaValue: 'التشبع {saturation}، السطوع {brightness}',
    hue: 'درجة اللون',
    alpha: 'العتامة',
    value: 'قيمة اللون',
    swatches: 'ألوان جاهزة',
    clear: 'مسح',
    empty: 'اختر لونًا'
  },
  rating: {
    label: 'التقييم',
    value: '{value} من {max}',
    empty: 'بدون تقييم'
  },
  slider: {
    rangeStart: '{value} بداية النطاق',
    rangeEnd: '{value} نهاية النطاق'
  },
  number: {
    increase: 'زيادة',
    decrease: 'إنقاص'
  },
  pagination: {
    label: 'ترقيم الصفحات',
    page: 'الصفحة {page}',
    status: 'الصفحة {page} من {total}',
    previous: 'الصفحة السابقة',
    next: 'الصفحة التالية',
    first: 'الصفحة الأولى',
    last: 'الصفحة الأخيرة'
  },
  carousel: {
    label: 'شريط عرض',
    slide: 'الشريحة {index} من {total}',
    previous: 'الشريحة السابقة',
    next: 'الشريحة التالية',
    pause: 'إيقاف عرض الشرائح مؤقتًا',
    play: 'تشغيل عرض الشرائح'
  },
  picker: {
    previousMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    previousYear: 'السنة السابقة',
    nextYear: 'السنة التالية',
    previousYears: 'السنوات السابقة',
    nextYears: 'السنوات التالية',
    chooseMonth: 'اختر شهرًا',
    chooseYear: 'اختر سنة',
    today: 'اليوم',
    thisMonth: 'هذا الشهر',
    thisYear: 'هذه السنة',
    now: 'الآن',
    clear: 'مسح',
    done: 'تم',
    hour: 'الساعة',
    minute: 'الدقيقة',
    second: 'الثانية',
    meridiem: 'ص/م',
    start: 'البداية',
    end: 'النهاية'
  },
  gallery: {
    label: 'معرض صور',
    item: 'الصورة {index} من {total}',
    previous: 'الصورة السابقة',
    next: 'الصورة التالية'
  },
  image: { unavailable: 'الصورة غير متاحة', preview: 'تكبير الصورة' },
  chart: {
    label: 'رسم بياني',
    size: 'الحجم',
    title: 'التسمية',
    start: 'البداية',
    end: 'النهاية',
    summary: 'نقاط البيانات: {count}. النطاق: من {min} إلى {max}.',
    summarySecondary: 'على المحور الثانوي، نقاط البيانات: {count}. النطاق: من {min} إلى {max}.',
    exportCsv: 'تصدير CSV',
    exportNamed: 'تصدير {name} بتنسيق CSV'
  },
  panes: { handle: 'تغيير حجم الأجزاء' },
  scroll: { label: 'محتوى قابل للتمرير', previous: 'التمرير للخلف', next: 'التمرير للأمام' },
  breadcrumb: {
    label: 'مسار التنقل',
    expand: 'إظهار الخطوات المخفية'
  },
  anchor: { label: 'في هذه الصفحة' },
  transfer: {
    source: 'المتاح',
    target: 'المحدد',
    toTarget: 'النقل إلى المحدد',
    toSource: 'الإرجاع إلى المتاح',
    search: 'بحث',
    selectAll: 'تحديد الكل',
    empty: 'لا شيء هنا',
    moved: 'نُقل إلى {list}: {count}'
  },
  command: {
    label: 'لوحة الأوامر',
    search: 'اكتب أمراً أو ابحث…',
    empty: 'لا توجد أوامر مطابقة'
  },
  combobox: {
    empty: 'لا توجد نتائج مطابقة',
    remove: 'إزالة {label}',
    add: 'إضافة «{label}»',
    open: 'فتح',
    search: 'بحث'
  },
  toast: {
    label: 'الإشعارات'
  },
  overlay: {
    label: 'جارٍ التحميل'
  },
  window: {
    minimize: 'تصغير',
    maximize: 'تكبير',
    restore: 'استعادة',
    resize: 'تغيير حجم النافذة',
    resizeHint: 'استخدم مفاتيح الأسهم لتغيير حجم النافذة'
  },
  layout: {
    skipToContent: 'تخطي إلى المحتوى',
    sidebar: 'الشريط الجانبي',
    openSidebar: 'فتح الشريط الجانبي',
    closeSidebar: 'إغلاق الشريط الجانبي',
    resizeSidebar: 'تغيير حجم الشريط الجانبي'
  },
  code: {
    code: 'شفرة',
    copy: 'نسخ',
    copied: 'تم النسخ',
    copyFailed: 'تعذّر النسخ',
    raw: 'خام',
    prompt: 'موجّه الأوامر'
  },
  steps: {
    previous: 'السابق',
    next: 'التالي',
    done: 'تم',
    skip: 'تخطي',
    restart: 'البدء من جديد',
    completed: 'اكتملت جميع الخطوات',
    steps: 'الخطوات',
    position: '{index} من {total}',
    step: 'الخطوة {index}: {title}'
  },
  otp: {
    slot: 'الحرف {index} من {total}'
  },
  file: {
    title: 'أفلت الملفات هنا أو انقر للاستعراض',
    remove: 'إزالة {name}'
  },
  timeline: {
    complete: 'مكتمل',
    upcoming: 'قادم'
  },
  run: {
    pending: 'في الانتظار',
    running: 'قيد التنفيذ',
    success: 'اكتمل',
    error: 'فشل'
  },
  tool: {
    arguments: 'الوسائط',
    result: 'النتيجة'
  },
  approval: {
    request: 'يلزم إذن',
    answered: 'تمت الإجابة',
    low: 'خطر منخفض',
    medium: 'خطر متوسط',
    high: 'خطر مرتفع'
  },
  reasoning: {
    thinking: 'يفكر…',
    thought: 'فكّر لمدة {duration}',
    done: 'انتهى من التفكير'
  },
  context: {
    label: 'السياق',
    input: 'المدخلات',
    output: 'المخرجات',
    reasoning: 'الاستدلال',
    cached: 'مخزَّن مؤقتًا',
    cost: 'التكلفة التقديرية',
    usage: '{used} من {max}'
  },
  sources: {
    title: 'المصادر',
    citation: 'المصدر {index}'
  },
  prompt: {
    send: 'إرسال',
    stop: 'إيقاف',
    drop: 'أفلِت الملفات هنا لإرفاقها'
  }
};
