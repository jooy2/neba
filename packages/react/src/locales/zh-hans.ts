/**
 * Simplified Chinese.
 *
 * Keyed by script rather than by region: `zh-CN`, `zh-SG` and `zh-MY` all
 * resolve to this one.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, zhHans } from 'neba/locales';
 *
 * registerMessages('zh-hans', zhHans);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const zhHans: NebaLocale = {
  action: {
    close: '关闭',
    dismiss: '关闭',
    clear: '清除',
    remove: '移除',
    removeLabel: '移除 {label}'
  },
  confirm: {
    confirm: '确认',
    cancel: '取消'
  },
  link: { newTab: '(在新标签页中打开)' },
  spoiler: {
    reveal: '显示内容',
    hide: '隐藏',
    notice: '此内容可能包含剧透'
  },
  chat: {
    sending: '发送中',
    sent: '已发送',
    delivered: '已送达',
    read: '已读',
    failed: '发送失败',
    typing: '正在输入…'
  },
  empty: { title: '暂无内容' },
  table: {
    search: '搜索',
    selectAll: '全选所有行',
    selectRow: '选择此行',
    rowsPerPage: '每页行数',
    range: '第 {start}–{end} 行，共 {total} 行',
    selected: '已选择 {count} 行',
    empty: '暂无数据',
    exportCsv: '导出 CSV',
    noGroup: '未分组',
    resizeColumn: '调整{column}的宽度',
    sortAscending: '第 {order} 排序，升序',
    sortDescending: '第 {order} 排序，降序'
  },
  color: {
    area: '饱和度和明度',
    areaValue: '饱和度 {saturation}，明度 {brightness}',
    hue: '色相',
    alpha: '不透明度',
    value: '颜色值',
    swatches: '预设颜色',
    clear: '清除',
    empty: '选择颜色'
  },
  rating: {
    label: '评分',
    value: '{max} 分中的 {value} 分',
    empty: '未评分'
  },
  slider: {
    rangeStart: '{value} 范围起点',
    rangeEnd: '{value} 范围终点'
  },
  number: {
    increase: '增加',
    decrease: '减少'
  },
  pagination: {
    label: '分页',
    page: '第 {page} 页',
    status: '第 {page} 页，共 {total} 页',
    previous: '上一页',
    next: '下一页',
    first: '第一页',
    last: '最后一页'
  },
  carousel: {
    label: '轮播',
    slide: '第 {index} 张，共 {total} 张',
    previous: '上一张',
    next: '下一张',
    pause: '暂停幻灯片播放',
    play: '播放幻灯片'
  },
  picker: {
    previousMonth: '上个月',
    nextMonth: '下个月',
    previousYear: '上一年',
    nextYear: '下一年',
    previousYears: '上一组年份',
    nextYears: '下一组年份',
    chooseMonth: '选择月份',
    chooseYear: '选择年份',
    today: '今天',
    thisMonth: '本月',
    thisYear: '今年',
    now: '现在',
    clear: '清除',
    done: '完成',
    hour: '时',
    minute: '分',
    second: '秒',
    meridiem: '上午/下午',
    start: '开始',
    end: '结束'
  },
  gallery: {
    label: '图库',
    item: '第 {index} 张，共 {total} 张',
    previous: '上一张图片',
    next: '下一张图片'
  },
  image: { unavailable: '图片不可用', preview: '放大图片' },
  chart: {
    label: '图表',
    size: '大小',
    title: '标签',
    start: '开始',
    end: '结束',
    summary: '数据点：{count} 个。范围：{min} 至 {max}。',
    summarySecondary: '次坐标轴数据点：{count} 个。范围：{min} 至 {max}。',
    exportCsv: '导出 CSV',
    exportNamed: '将{name}导出为 CSV'
  },
  panes: { handle: '调整窗格大小' },
  scroll: { label: '可滚动内容', previous: '向前滚动', next: '向后滚动' },
  breadcrumb: {
    label: '面包屑导航',
    expand: '显示隐藏的层级'
  },
  anchor: { label: '本页内容' },
  transfer: {
    source: '可选',
    target: '已选',
    toTarget: '移到已选',
    toSource: '移回可选',
    search: '搜索',
    selectAll: '全选',
    empty: '这里没有内容',
    moved: '已将 {count} 项移至{list}'
  },
  command: {
    label: '命令面板',
    search: '输入命令或搜索…',
    empty: '未找到命令'
  },
  combobox: {
    empty: '无匹配项',
    remove: '移除 {label}',
    add: '添加“{label}”',
    open: '打开',
    search: '搜索'
  },
  toast: {
    label: '通知'
  },
  overlay: {
    label: '加载中'
  },
  window: {
    minimize: '最小化',
    maximize: '最大化',
    restore: '向下还原',
    resize: '调整窗口大小',
    resizeHint: '使用方向键调整窗口大小'
  },
  layout: {
    skipToContent: '跳到主要内容',
    sidebar: '侧边栏',
    openSidebar: '打开侧边栏',
    closeSidebar: '关闭侧边栏',
    resizeSidebar: '调整侧边栏宽度'
  },
  code: {
    code: '代码',
    copy: '复制',
    copied: '已复制',
    copyFailed: '无法复制',
    raw: '原始',
    prompt: '提示符'
  },
  steps: {
    previous: '上一步',
    next: '下一步',
    done: '完成',
    skip: '跳过',
    restart: '重新开始',
    completed: '所有步骤已完成',
    steps: '步骤',
    position: '第 {index} 步，共 {total} 步',
    step: '第 {index} 步：{title}'
  },
  otp: {
    slot: '第 {index} 个字符，共 {total} 个'
  },
  file: {
    title: '将文件拖放到此处，或点击浏览',
    remove: '移除 {name}'
  },
  timeline: {
    complete: '已完成',
    upcoming: '未开始'
  },
  run: {
    pending: '等待中',
    running: '运行中',
    success: '已完成',
    error: '已失败'
  },
  tool: {
    arguments: '参数',
    result: '结果'
  },
  approval: {
    request: '需要授权',
    answered: '已回应',
    low: '低风险',
    medium: '中风险',
    high: '高风险'
  },
  reasoning: {
    thinking: '思考中…',
    thought: '思考了 {duration}',
    done: '思考完成'
  },
  context: {
    label: '上下文',
    input: '输入',
    output: '输出',
    reasoning: '推理',
    cached: '缓存',
    cost: '预估费用',
    usage: '{max} 中的 {used}'
  },
  sources: {
    title: '来源',
    citation: '来源 {index}'
  },
  prompt: {
    send: '发送',
    stop: '停止',
    drop: '将文件拖到这里以添加附件'
  }
};
