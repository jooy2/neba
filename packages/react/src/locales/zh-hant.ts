/**
 * Traditional Chinese.
 *
 * Keyed by script rather than by region: `zh-TW`, `zh-HK` and `zh-MO` all
 * resolve to this one.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, zhHant } from 'neba/locales';
 *
 * registerMessages('zh-hant', zhHant);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const zhHant: NebaLocale = {
  action: {
    close: '關閉',
    dismiss: '關閉',
    clear: '清除',
    remove: '移除',
    removeLabel: '移除 {label}'
  },
  confirm: {
    confirm: '確認',
    cancel: '取消'
  },
  link: { newTab: '(在新分頁中開啟)' },
  spoiler: {
    reveal: '顯示內容',
    hide: '隱藏',
    notice: '此內容可能包含劇透'
  },
  chat: {
    sending: '傳送中',
    sent: '已傳送',
    delivered: '已送達',
    read: '已讀',
    failed: '傳送失敗',
    typing: '正在輸入…'
  },
  empty: { title: '沒有內容' },
  table: {
    search: '搜尋',
    selectAll: '全選所有列',
    selectRow: '選擇此列',
    rowsPerPage: '每頁列數',
    range: '第 {start}–{end} 列，共 {total} 列',
    selected: '已選擇 {count} 列',
    empty: '沒有資料',
    exportCsv: '匯出 CSV',
    noGroup: '未分組',
    resizeColumn: '調整{column}的寬度',
    sortAscending: '第 {order} 排序，升冪',
    sortDescending: '第 {order} 排序，降冪'
  },
  color: {
    area: '飽和度與明度',
    areaValue: '飽和度 {saturation}，明度 {brightness}',
    hue: '色相',
    alpha: '不透明度',
    value: '顏色值',
    swatches: '預設顏色',
    clear: '清除',
    empty: '選擇顏色'
  },
  rating: {
    label: '評分',
    value: '{max} 分中的 {value} 分',
    empty: '未評分'
  },
  slider: {
    rangeStart: '{value} 範圍起點',
    rangeEnd: '{value} 範圍終點'
  },
  number: {
    increase: '增加',
    decrease: '減少'
  },
  pagination: {
    label: '分頁',
    page: '第 {page} 頁',
    status: '第 {page} 頁，共 {total} 頁',
    previous: '上一頁',
    next: '下一頁',
    first: '第一頁',
    last: '最後一頁'
  },
  carousel: {
    label: '輪播',
    slide: '第 {index} 張，共 {total} 張',
    previous: '上一張',
    next: '下一張',
    pause: '暫停投影片播放',
    play: '播放投影片'
  },
  picker: {
    previousMonth: '上個月',
    nextMonth: '下個月',
    previousYear: '上一年',
    nextYear: '下一年',
    previousYears: '上一組年份',
    nextYears: '下一組年份',
    chooseMonth: '選擇月份',
    chooseYear: '選擇年份',
    today: '今天',
    thisMonth: '本月',
    thisYear: '今年',
    now: '現在',
    clear: '清除',
    done: '完成',
    hour: '時',
    minute: '分',
    second: '秒',
    meridiem: '上午/下午',
    start: '開始',
    end: '結束'
  },
  gallery: {
    label: '圖庫',
    item: '第 {index} 張，共 {total} 張',
    previous: '上一張圖片',
    next: '下一張圖片'
  },
  image: { unavailable: '圖片無法顯示', preview: '放大圖片' },
  chart: {
    label: '圖表',
    size: '大小',
    title: '標籤',
    start: '開始',
    end: '結束',
    summary: '資料點：{count} 個。範圍：{min} 至 {max}。',
    summarySecondary: '副座標軸資料點：{count} 個。範圍：{min} 至 {max}。',
    exportCsv: '匯出 CSV',
    exportNamed: '將{name}匯出為 CSV'
  },
  panes: { handle: '調整窗格大小' },
  scroll: { label: '可捲動內容', previous: '向前捲動', next: '向後捲動' },
  breadcrumb: {
    label: '麵包屑導覽',
    expand: '顯示隱藏的層級'
  },
  anchor: { label: '本頁內容' },
  transfer: {
    source: '可選',
    target: '已選',
    toTarget: '移到已選',
    toSource: '移回可選',
    search: '搜尋',
    selectAll: '全選',
    empty: '這裡沒有內容',
    moved: '已將 {count} 項移至{list}'
  },
  command: {
    label: '命令面板',
    search: '輸入命令或搜尋…',
    empty: '找不到命令'
  },
  combobox: {
    empty: '沒有相符的項目',
    remove: '移除 {label}',
    add: '新增「{label}」',
    open: '開啟',
    search: '搜尋'
  },
  toast: {
    label: '通知'
  },
  overlay: {
    label: '載入中'
  },
  window: {
    minimize: '最小化',
    maximize: '最大化',
    restore: '還原',
    resize: '調整視窗大小',
    resizeHint: '使用方向鍵調整視窗大小'
  },
  layout: {
    skipToContent: '跳至主要內容',
    sidebar: '側邊欄',
    openSidebar: '開啟側邊欄',
    closeSidebar: '關閉側邊欄',
    resizeSidebar: '調整側邊欄寬度'
  },
  code: {
    code: '程式碼',
    copy: '複製',
    copied: '已複製',
    copyFailed: '無法複製',
    raw: '原始',
    prompt: '提示符號'
  },
  steps: {
    previous: '上一步',
    next: '下一步',
    done: '完成',
    skip: '跳過',
    restart: '重新開始',
    completed: '所有步驟已完成',
    steps: '步驟',
    position: '第 {index} 步，共 {total} 步',
    step: '第 {index} 步：{title}'
  },
  otp: {
    slot: '第 {index} 個字元，共 {total} 個'
  },
  file: {
    title: '將檔案拖放到這裡，或點擊瀏覽',
    remove: '移除 {name}'
  },
  timeline: {
    complete: '已完成',
    upcoming: '未開始'
  },
  run: {
    pending: '等待中',
    running: '執行中',
    success: '已完成',
    error: '已失敗'
  },
  tool: {
    arguments: '參數',
    result: '結果'
  },
  approval: {
    request: '需要授權',
    answered: '已回應',
    low: '低風險',
    medium: '中風險',
    high: '高風險'
  },
  reasoning: {
    thinking: '思考中…',
    thought: '思考了 {duration}',
    done: '思考完成'
  },
  context: {
    label: '上下文',
    input: '輸入',
    output: '輸出',
    reasoning: '推理',
    cached: '快取',
    cost: '預估費用',
    usage: '{max} 中的 {used}'
  },
  sources: {
    title: '來源',
    citation: '來源 {index}'
  },
  prompt: {
    send: '傳送',
    stop: '停止',
    drop: '將檔案拖到這裡以附加'
  }
};
