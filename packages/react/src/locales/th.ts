/**
 * Thai.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, th } from 'neba/locales';
 *
 * registerMessages('th', th);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const th: NebaLocale = {
  action: {
    close: 'ปิด',
    dismiss: 'ปิดการแจ้งเตือน',
    clear: 'ล้าง',
    remove: 'นำออก',
    removeLabel: 'นำ {label} ออก'
  },
  confirm: {
    confirm: 'ยืนยัน',
    cancel: 'ยกเลิก'
  },
  link: { newTab: '(เปิดในแท็บใหม่)' },
  spoiler: {
    reveal: 'แสดงเนื้อหา',
    hide: 'ซ่อน',
    notice: 'อาจมีการเปิดเผยเนื้อหา'
  },
  chat: {
    sending: 'กำลังส่ง',
    sent: 'ส่งแล้ว',
    delivered: 'ส่งถึงแล้ว',
    read: 'อ่านแล้ว',
    failed: 'ส่งไม่สำเร็จ',
    typing: 'กำลังพิมพ์…'
  },
  empty: { title: 'ไม่มีอะไรที่นี่' },
  table: {
    search: 'ค้นหา',
    selectAll: 'เลือกทุกแถว',
    selectRow: 'เลือกแถวนี้',
    rowsPerPage: 'จำนวนแถวต่อหน้า',
    range: '{start}–{end} จาก {total}',
    selected: 'เลือกแล้ว {count} รายการ',
    empty: 'ไม่มีข้อมูล',
    exportCsv: 'ส่งออก CSV',
    noGroup: 'ไม่มีกลุ่ม',
    resizeColumn: 'ปรับความกว้างของ {column}',
    sortAscending: 'การเรียงลำดับที่ {order} จากน้อยไปมาก',
    sortDescending: 'การเรียงลำดับที่ {order} จากมากไปน้อย'
  },
  color: {
    area: 'ความอิ่มตัวและความสว่าง',
    areaValue: 'ความอิ่มตัว {saturation}, ความสว่าง {brightness}',
    hue: 'เฉดสี',
    alpha: 'ความทึบ',
    value: 'ค่าสี',
    swatches: 'สีที่กำหนดไว้',
    clear: 'ล้าง',
    empty: 'เลือกสี'
  },
  rating: {
    label: 'คะแนน',
    value: '{value} จาก {max}',
    empty: 'ยังไม่มีคะแนน'
  },
  slider: {
    rangeStart: '{value} จุดเริ่มต้นช่วง',
    rangeEnd: '{value} จุดสิ้นสุดช่วง'
  },
  number: {
    increase: 'เพิ่ม',
    decrease: 'ลด'
  },
  pagination: {
    label: 'การแบ่งหน้า',
    page: 'หน้า {page}',
    status: 'หน้า {page} จาก {total}',
    previous: 'หน้าก่อนหน้า',
    next: 'หน้าถัดไป',
    first: 'หน้าแรก',
    last: 'หน้าสุดท้าย'
  },
  carousel: {
    label: 'ภาพเลื่อน',
    slide: 'สไลด์ {index} จาก {total}',
    previous: 'สไลด์ก่อนหน้า',
    next: 'สไลด์ถัดไป',
    pause: 'หยุดสไลด์โชว์ชั่วคราว',
    play: 'เล่นสไลด์โชว์'
  },
  picker: {
    previousMonth: 'เดือนก่อนหน้า',
    nextMonth: 'เดือนถัดไป',
    previousYear: 'ปีก่อนหน้า',
    nextYear: 'ปีถัดไป',
    previousYears: 'ช่วงปีก่อนหน้า',
    nextYears: 'ช่วงปีถัดไป',
    chooseMonth: 'เลือกเดือน',
    chooseYear: 'เลือกปี',
    today: 'วันนี้',
    thisMonth: 'เดือนนี้',
    thisYear: 'ปีนี้',
    now: 'ตอนนี้',
    clear: 'ล้าง',
    done: 'เสร็จสิ้น',
    hour: 'ชั่วโมง',
    minute: 'นาที',
    second: 'วินาที',
    meridiem: 'AM/PM',
    start: 'เริ่ม',
    end: 'สิ้นสุด'
  },
  gallery: {
    label: 'แกลเลอรี',
    item: 'รูปที่ {index} จาก {total}',
    previous: 'รูปก่อนหน้า',
    next: 'รูปถัดไป'
  },
  image: { unavailable: 'ไม่พบรูปภาพ', preview: 'ขยายภาพ' },
  chart: {
    label: 'แผนภูมิ',
    size: 'ขนาด',
    title: 'ป้ายกำกับ',
    start: 'เริ่มต้น',
    end: 'สิ้นสุด',
    summary: 'จุดข้อมูล: {count} ช่วง: {min} ถึง {max}',
    summarySecondary: 'แกนรอง จุดข้อมูล: {count} ช่วง: {min} ถึง {max}',
    exportCsv: 'ส่งออก CSV',
    exportNamed: 'ส่งออก {name} เป็น CSV'
  },
  panes: { handle: 'ปรับขนาดแผง' },
  scroll: { label: 'เนื้อหาที่เลื่อนได้', previous: 'เลื่อนย้อนกลับ', next: 'เลื่อนไปข้างหน้า' },
  breadcrumb: {
    label: 'เส้นทางนำทาง',
    expand: 'แสดงขั้นตอนที่ซ่อนอยู่'
  },
  anchor: { label: 'ในหน้านี้' },
  transfer: {
    source: 'ที่มีอยู่',
    target: 'ที่เลือก',
    toTarget: 'ย้ายไปที่เลือก',
    toSource: 'ย้ายกลับไปที่มีอยู่',
    search: 'ค้นหา',
    selectAll: 'เลือกทั้งหมด',
    empty: 'ไม่มีรายการ',
    moved: 'ย้ายไปที่{list}แล้ว {count} รายการ'
  },
  command: {
    label: 'แผงคำสั่ง',
    search: 'พิมพ์คำสั่งหรือค้นหา…',
    empty: 'ไม่พบคำสั่ง'
  },
  combobox: {
    empty: 'ไม่พบรายการที่ตรงกัน',
    remove: 'นำ {label} ออก',
    add: 'เพิ่ม “{label}”',
    open: 'เปิด',
    search: 'ค้นหา'
  },
  toast: {
    label: 'การแจ้งเตือน'
  },
  overlay: {
    label: 'กำลังโหลด'
  },
  window: {
    minimize: 'ย่อ',
    maximize: 'ขยาย',
    restore: 'คืนค่า',
    resize: 'ปรับขนาดหน้าต่าง',
    resizeHint: 'ใช้ปุ่มลูกศรเพื่อปรับขนาดหน้าต่าง'
  },
  layout: {
    skipToContent: 'ข้ามไปยังเนื้อหา',
    sidebar: 'แถบด้านข้าง',
    openSidebar: 'เปิดแถบด้านข้าง',
    closeSidebar: 'ปิดแถบด้านข้าง',
    resizeSidebar: 'ปรับขนาดแถบด้านข้าง'
  },
  code: {
    code: 'โค้ด',
    copy: 'คัดลอก',
    copied: 'คัดลอกแล้ว',
    copyFailed: 'คัดลอกไม่ได้',
    raw: 'ต้นฉบับ',
    prompt: 'พร้อมต์'
  },
  steps: {
    previous: 'ก่อนหน้า',
    next: 'ถัดไป',
    done: 'เสร็จสิ้น',
    skip: 'ข้าม',
    restart: 'เริ่มใหม่',
    completed: 'ครบทุกขั้นตอนแล้ว',
    steps: 'ขั้นตอน',
    position: '{index} จาก {total}',
    step: 'ขั้นตอนที่ {index}: {title}'
  },
  otp: {
    slot: 'อักขระที่ {index} จาก {total}'
  },
  file: {
    title: 'วางไฟล์ที่นี่ หรือคลิกเพื่อเลือกไฟล์',
    remove: 'นำ {name} ออก'
  },
  timeline: {
    complete: 'เสร็จแล้ว',
    upcoming: 'ยังไม่ถึง'
  },
  run: {
    pending: 'รอดำเนินการ',
    running: 'กำลังทำงาน',
    success: 'เสร็จสิ้น',
    error: 'ล้มเหลว'
  },
  tool: {
    arguments: 'อาร์กิวเมนต์',
    result: 'ผลลัพธ์'
  },
  approval: {
    request: 'ต้องขออนุญาต',
    answered: 'ตอบแล้ว',
    low: 'ความเสี่ยงต่ำ',
    medium: 'ความเสี่ยงปานกลาง',
    high: 'ความเสี่ยงสูง'
  },
  reasoning: {
    thinking: 'กำลังคิด…',
    thought: 'คิดอยู่ {duration}',
    done: 'คิดเสร็จแล้ว'
  },
  context: {
    label: 'บริบท',
    input: 'อินพุต',
    output: 'เอาต์พุต',
    reasoning: 'การให้เหตุผล',
    cached: 'แคช',
    cost: 'ค่าใช้จ่ายโดยประมาณ',
    usage: '{used} จาก {max}'
  },
  sources: {
    title: 'แหล่งที่มา',
    citation: 'แหล่งที่มา {index}'
  },
  prompt: {
    send: 'ส่ง',
    stop: 'หยุด',
    drop: 'วางไฟล์ที่นี่เพื่อแนบ'
  }
};
