/**
 * Indonesian.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, id } from 'neba/locales';
 *
 * registerMessages('id', id);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const id: NebaLocale = {
  action: {
    close: 'Tutup',
    dismiss: 'Abaikan',
    clear: 'Bersihkan',
    remove: 'Hapus',
    removeLabel: 'Hapus {label}'
  },
  confirm: {
    confirm: 'Konfirmasi',
    cancel: 'Batal'
  },
  link: { newTab: '(terbuka di tab baru)' },
  spoiler: {
    reveal: 'Tampilkan',
    hide: 'Sembunyikan',
    notice: 'Mungkin mengandung spoiler'
  },
  chat: {
    sending: 'Mengirim',
    sent: 'Terkirim',
    delivered: 'Diterima',
    read: 'Dibaca',
    failed: 'Gagal terkirim',
    typing: 'Sedang mengetik…'
  },
  empty: { title: 'Tidak ada apa-apa di sini' },
  table: {
    search: 'Cari',
    selectAll: 'Pilih semua baris',
    selectRow: 'Pilih baris',
    rowsPerPage: 'Baris per halaman',
    range: '{start}–{end} dari {total}',
    selected: '{count} dipilih',
    empty: 'Tidak ada data',
    exportCsv: 'Ekspor CSV',
    noGroup: 'Tanpa grup',
    resizeColumn: 'Ubah lebar {column}',
    sortAscending: 'urutan {order}, naik',
    sortDescending: 'urutan {order}, turun'
  },
  color: {
    area: 'Saturasi dan kecerahan',
    areaValue: 'Saturasi {saturation}, kecerahan {brightness}',
    hue: 'Rona',
    alpha: 'Opasitas',
    value: 'Nilai warna',
    swatches: 'Warna preset',
    clear: 'Hapus',
    empty: 'Pilih warna'
  },
  rating: {
    label: 'Peringkat',
    value: '{value} dari {max}',
    empty: 'Belum ada peringkat'
  },
  slider: {
    rangeStart: '{value} awal rentang',
    rangeEnd: '{value} akhir rentang'
  },
  number: {
    increase: 'Tambah',
    decrease: 'Kurangi'
  },
  pagination: {
    label: 'Penomoran halaman',
    page: 'Halaman {page}',
    status: 'Halaman {page} dari {total}',
    previous: 'Halaman sebelumnya',
    next: 'Halaman berikutnya',
    first: 'Halaman pertama',
    last: 'Halaman terakhir'
  },
  carousel: {
    label: 'Korsel',
    slide: 'Slide {index} dari {total}',
    previous: 'Slide sebelumnya',
    next: 'Slide berikutnya',
    pause: 'Jeda tayangan slide',
    play: 'Putar tayangan slide'
  },
  picker: {
    previousMonth: 'Bulan sebelumnya',
    nextMonth: 'Bulan berikutnya',
    previousYear: 'Tahun sebelumnya',
    nextYear: 'Tahun berikutnya',
    previousYears: 'Tahun-tahun sebelumnya',
    nextYears: 'Tahun-tahun berikutnya',
    chooseMonth: 'Pilih bulan',
    chooseYear: 'Pilih tahun',
    today: 'Hari ini',
    thisMonth: 'Bulan ini',
    thisYear: 'Tahun ini',
    now: 'Sekarang',
    clear: 'Hapus',
    done: 'Selesai',
    hour: 'Jam',
    minute: 'Menit',
    second: 'Detik',
    meridiem: 'AM/PM',
    start: 'Mulai',
    end: 'Selesai'
  },
  gallery: {
    label: 'Galeri',
    item: 'Gambar {index} dari {total}',
    previous: 'Gambar sebelumnya',
    next: 'Gambar berikutnya'
  },
  image: { unavailable: 'Gambar tidak tersedia', preview: 'Perbesar gambar' },
  chart: {
    label: 'Bagan',
    size: 'Ukuran',
    title: 'Label',
    start: 'Mulai',
    end: 'Selesai',
    summary: 'Titik data: {count}. Rentang: {min} sampai {max}.',
    summarySecondary: 'Pada sumbu kedua, titik data: {count}. Rentang: {min} sampai {max}.',
    exportCsv: 'Ekspor CSV',
    exportNamed: 'Ekspor {name} sebagai CSV'
  },
  panes: { handle: 'Ubah ukuran panel' },
  scroll: {
    label: 'Konten yang dapat digulir',
    previous: 'Gulir ke belakang',
    next: 'Gulir ke depan'
  },
  breadcrumb: {
    label: 'Remah roti',
    expand: 'Tampilkan langkah tersembunyi'
  },
  anchor: { label: 'Di halaman ini' },
  transfer: {
    source: 'Tersedia',
    target: 'Terpilih',
    toTarget: 'Pindahkan ke terpilih',
    toSource: 'Kembalikan ke tersedia',
    search: 'Cari',
    selectAll: 'Pilih semua',
    empty: 'Tidak ada apa pun',
    moved: 'Dipindahkan ke {list}: {count}'
  },
  command: {
    label: 'Palet perintah',
    search: 'Ketik perintah atau cari…',
    empty: 'Perintah tidak ditemukan'
  },
  combobox: {
    empty: 'Tidak ada yang cocok',
    remove: 'Hapus {label}',
    add: 'Tambahkan “{label}”',
    open: 'Buka',
    search: 'Cari'
  },
  toast: {
    label: 'Notifikasi'
  },
  overlay: {
    label: 'Memuat'
  },
  window: {
    minimize: 'Perkecil',
    maximize: 'Perbesar',
    restore: 'Pulihkan',
    resize: 'Ubah ukuran jendela',
    resizeHint: 'Gunakan tombol panah untuk mengubah ukuran jendela'
  },
  layout: {
    skipToContent: 'Lompat ke konten',
    sidebar: 'Bilah sisi',
    openSidebar: 'Buka bilah sisi',
    closeSidebar: 'Tutup bilah sisi',
    resizeSidebar: 'Ubah ukuran bilah sisi'
  },
  code: {
    code: 'Kode',
    copy: 'Salin',
    copied: 'Tersalin',
    copyFailed: 'Tidak dapat menyalin',
    raw: 'Mentah',
    prompt: 'Prompt'
  },
  steps: {
    previous: 'Sebelumnya',
    next: 'Berikutnya',
    done: 'Selesai',
    skip: 'Lewati',
    restart: 'Mulai lagi',
    completed: 'Semua langkah selesai',
    steps: 'Langkah',
    position: '{index} dari {total}',
    step: 'Langkah {index}: {title}'
  },
  otp: {
    slot: 'Karakter {index} dari {total}'
  },
  file: {
    title: 'Letakkan file di sini, atau klik untuk menelusuri',
    remove: 'Hapus {name}'
  },
  timeline: {
    complete: 'Selesai',
    upcoming: 'Mendatang'
  },
  run: {
    pending: 'Menunggu',
    running: 'Berjalan',
    success: 'Selesai',
    error: 'Gagal'
  },
  tool: {
    arguments: 'Argumen',
    result: 'Hasil'
  },
  approval: {
    request: 'Perlu izin',
    answered: 'Sudah dijawab',
    low: 'Risiko rendah',
    medium: 'Risiko sedang',
    high: 'Risiko tinggi'
  },
  reasoning: {
    thinking: 'Sedang berpikir…',
    thought: 'Berpikir selama {duration}',
    done: 'Selesai berpikir'
  },
  context: {
    label: 'Konteks',
    input: 'Masukan',
    output: 'Keluaran',
    reasoning: 'Penalaran',
    cached: 'Tersimpan',
    cost: 'Perkiraan biaya',
    usage: '{used} dari {max}'
  },
  sources: {
    title: 'Sumber',
    citation: 'Sumber {index}'
  },
  prompt: {
    send: 'Kirim',
    stop: 'Hentikan',
    drop: 'Lepas berkas di sini untuk melampirkan'
  }
};
