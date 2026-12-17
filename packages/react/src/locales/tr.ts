/**
 * Turkish.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, tr } from 'neba/locales';
 *
 * registerMessages('tr', tr);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const tr: NebaLocale = {
  action: {
    close: 'Kapat',
    dismiss: 'Yoksay',
    clear: 'Temizle',
    remove: 'Kaldır',
    removeLabel: '{label} kaldır'
  },
  confirm: {
    confirm: 'Onayla',
    cancel: 'İptal'
  },
  link: { newTab: '(yeni sekmede açılır)' },
  spoiler: {
    reveal: 'Göster',
    hide: 'Gizle',
    notice: 'Spoiler içerebilir'
  },
  chat: {
    sending: 'Gönderiliyor',
    sent: 'Gönderildi',
    delivered: 'İletildi',
    read: 'Okundu',
    failed: 'Gönderilemedi',
    typing: 'Yazıyor…'
  },
  empty: { title: 'Burada bir şey yok' },
  table: {
    search: 'Ara',
    selectAll: 'Tüm satırları seç',
    selectRow: 'Satırı seç',
    rowsPerPage: 'Sayfa başına satır',
    range: '{total} kayıttan {start}–{end}',
    selected: '{count} seçildi',
    empty: 'Veri yok',
    exportCsv: 'CSV dışa aktar',
    noGroup: 'Grupsuz',
    resizeColumn: '{column} genişliğini ayarla',
    sortAscending: 'sıralama {order}, artan',
    sortDescending: 'sıralama {order}, azalan'
  },
  color: {
    area: 'Doygunluk ve parlaklık',
    areaValue: 'Doygunluk {saturation}, parlaklık {brightness}',
    hue: 'Renk tonu',
    alpha: 'Opaklık',
    value: 'Renk değeri',
    swatches: 'Hazır renkler',
    clear: 'Temizle',
    empty: 'Bir renk seçin'
  },
  rating: {
    label: 'Değerlendirme',
    value: '{max} üzerinden {value}',
    empty: 'Değerlendirilmedi'
  },
  slider: {
    rangeStart: '{value} aralık başlangıcı',
    rangeEnd: '{value} aralık sonu'
  },
  number: {
    increase: 'Artır',
    decrease: 'Azalt'
  },
  pagination: {
    label: 'Sayfalama',
    page: '{page}. sayfa',
    status: '{total} sayfadan {page}. sayfa',
    previous: 'Önceki sayfa',
    next: 'Sonraki sayfa',
    first: 'İlk sayfa',
    last: 'Son sayfa'
  },
  carousel: {
    label: 'Karusel',
    slide: '{total} slayttan {index}. slayt',
    previous: 'Önceki slayt',
    next: 'Sonraki slayt',
    pause: 'Slayt gösterisini duraklat',
    play: 'Slayt gösterisini oynat'
  },
  picker: {
    previousMonth: 'Önceki ay',
    nextMonth: 'Sonraki ay',
    previousYear: 'Önceki yıl',
    nextYear: 'Sonraki yıl',
    previousYears: 'Önceki yıllar',
    nextYears: 'Sonraki yıllar',
    chooseMonth: 'Bir ay seçin',
    chooseYear: 'Bir yıl seçin',
    today: 'Bugün',
    thisMonth: 'Bu ay',
    thisYear: 'Bu yıl',
    now: 'Şimdi',
    clear: 'Temizle',
    done: 'Bitti',
    hour: 'Saat',
    minute: 'Dakika',
    second: 'Saniye',
    meridiem: 'ÖÖ/ÖS',
    start: 'Başlangıç',
    end: 'Bitiş'
  },
  gallery: {
    label: 'Galeri',
    item: '{total} görselden {index}. görsel',
    previous: 'Önceki görsel',
    next: 'Sonraki görsel'
  },
  image: { unavailable: 'Görsel kullanılamıyor', preview: 'Görseli büyüt' },
  chart: {
    label: 'Grafik',
    size: 'Boyut',
    title: 'Etiket',
    start: 'Başlangıç',
    end: 'Bitiş',
    summary: 'Veri noktası: {count}. Aralık: {min} ile {max} arası.',
    summarySecondary: 'İkincil eksende veri noktası: {count}. Aralık: {min} ile {max} arası.',
    exportCsv: 'CSV dışa aktar',
    exportNamed: '{name} verilerini CSV olarak dışa aktar'
  },
  panes: { handle: 'Bölmeleri yeniden boyutlandır' },
  scroll: { label: 'Kaydırılabilir içerik', previous: 'Geri kaydır', next: 'İleri kaydır' },
  breadcrumb: {
    label: 'Gezinti yolu',
    expand: 'Gizli adımları göster'
  },
  anchor: { label: 'Bu sayfada' },
  transfer: {
    source: 'Kullanılabilir',
    target: 'Seçili',
    toTarget: 'Seçilenlere taşı',
    toSource: 'Kullanılabilire geri al',
    search: 'Ara',
    selectAll: 'Tümünü seç',
    empty: 'Burada bir şey yok',
    moved: '{list} listesine taşınan: {count}'
  },
  command: {
    label: 'Komut paleti',
    search: 'Bir komut yazın veya arayın…',
    empty: 'Komut bulunamadı'
  },
  combobox: {
    empty: 'Eşleşme yok',
    remove: '{label} kaldır',
    add: '“{label}” ekle',
    open: 'Aç',
    search: 'Ara'
  },
  toast: {
    label: 'Bildirimler'
  },
  overlay: {
    label: 'Yükleniyor'
  },
  window: {
    minimize: 'Simge durumuna küçült',
    maximize: 'Ekranı kapla',
    restore: 'Geri yükle',
    resize: 'Pencereyi yeniden boyutlandır',
    resizeHint: 'Pencereyi yeniden boyutlandırmak için ok tuşlarını kullanın'
  },
  layout: {
    skipToContent: 'İçeriğe geç',
    sidebar: 'Kenar çubuğu',
    openSidebar: 'Kenar çubuğunu aç',
    closeSidebar: 'Kenar çubuğunu kapat',
    resizeSidebar: 'Kenar çubuğunu yeniden boyutlandır'
  },
  code: {
    code: 'Kod',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    copyFailed: 'Kopyalanamadı',
    raw: 'Ham',
    prompt: 'Komut istemi'
  },
  steps: {
    previous: 'Önceki',
    next: 'Sonraki',
    done: 'Bitti',
    skip: 'Atla',
    restart: 'Baştan başla',
    completed: 'Tüm adımlar tamamlandı',
    steps: 'Adımlar',
    position: '{total} adımdan {index}. adım',
    step: 'Adım {index}: {title}'
  },
  otp: {
    slot: '{total} karakterden {index}. karakter'
  },
  file: {
    title: 'Dosyaları buraya bırakın veya göz atmak için tıklayın',
    remove: '{name} kaldır'
  },
  timeline: {
    complete: 'Tamamlandı',
    upcoming: 'Sırada'
  },
  run: {
    pending: 'Bekliyor',
    running: 'Çalışıyor',
    success: 'Tamamlandı',
    error: 'Başarısız'
  },
  tool: {
    arguments: 'Bağımsız değişkenler',
    result: 'Sonuç'
  },
  approval: {
    request: 'İzin gerekiyor',
    answered: 'Yanıtlandı',
    low: 'Düşük risk',
    medium: 'Orta risk',
    high: 'Yüksek risk'
  },
  reasoning: {
    thinking: 'Düşünüyor…',
    thought: '{duration} düşündü',
    done: 'Düşünmeyi bitirdi'
  },
  context: {
    label: 'Bağlam',
    input: 'Girdi',
    output: 'Çıktı',
    reasoning: 'Akıl yürütme',
    cached: 'Önbellekten',
    cost: 'Tahmini maliyet',
    usage: '{max} içinde {used}'
  },
  sources: {
    title: 'Kaynaklar',
    citation: 'Kaynak {index}'
  },
  prompt: {
    send: 'Gönder',
    stop: 'Durdur',
    drop: 'Eklemek için dosyaları buraya bırakın'
  }
};
