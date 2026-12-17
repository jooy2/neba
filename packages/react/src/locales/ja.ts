/**
 * Japanese.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, ja } from 'neba/locales';
 *
 * registerMessages('ja', ja);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const ja: NebaLocale = {
  action: {
    close: '閉じる',
    dismiss: '閉じる',
    clear: 'クリア',
    remove: '削除',
    removeLabel: '{label} を削除'
  },
  confirm: {
    confirm: '確認',
    cancel: 'キャンセル'
  },
  link: { newTab: '(新しいタブで開きます)' },
  spoiler: {
    reveal: '表示する',
    hide: '隠す',
    notice: 'ネタバレを含む可能性があります'
  },
  chat: {
    sending: '送信中',
    sent: '送信済み',
    delivered: '配信済み',
    read: '既読',
    failed: '送信できませんでした',
    typing: '入力中…'
  },
  empty: { title: '表示するものがありません' },
  table: {
    search: '検索',
    selectAll: 'すべての行を選択',
    selectRow: '行を選択',
    rowsPerPage: '1 ページの行数',
    range: '{total} 件中 {start}–{end} 件',
    selected: '{count} 件を選択中',
    empty: 'データがありません',
    exportCsv: 'CSVをエクスポート',
    noGroup: 'グループなし',
    resizeColumn: '{column}の幅を変更',
    sortAscending: '並べ替え{order}番目、昇順',
    sortDescending: '並べ替え{order}番目、降順'
  },
  color: {
    area: '彩度と明度',
    areaValue: '彩度 {saturation}、明度 {brightness}',
    hue: '色相',
    alpha: '不透明度',
    value: 'カラー値',
    swatches: 'プリセットの色',
    clear: 'クリア',
    empty: '色を選択'
  },
  rating: {
    label: '評価',
    value: '{max} 段階中 {value}',
    empty: '評価なし'
  },
  slider: {
    rangeStart: '{value} 範囲の開始',
    rangeEnd: '{value} 範囲の終了'
  },
  number: {
    increase: '増やす',
    decrease: '減らす'
  },
  pagination: {
    label: 'ページ送り',
    page: '{page} ページ',
    status: '{total} ページ中 {page} ページ',
    previous: '前のページ',
    next: '次のページ',
    first: '最初のページ',
    last: '最後のページ'
  },
  carousel: {
    label: 'カルーセル',
    slide: '{total} 枚中 {index} 枚目',
    previous: '前のスライド',
    next: '次のスライド',
    pause: 'スライドショーを一時停止',
    play: 'スライドショーを再生'
  },
  picker: {
    previousMonth: '前の月',
    nextMonth: '次の月',
    previousYear: '前の年',
    nextYear: '次の年',
    previousYears: '前の年範囲',
    nextYears: '次の年範囲',
    chooseMonth: '月を選択',
    chooseYear: '年を選択',
    today: '今日',
    thisMonth: '今月',
    thisYear: '今年',
    now: '現在',
    clear: 'クリア',
    done: '完了',
    hour: '時',
    minute: '分',
    second: '秒',
    meridiem: '午前/午後',
    start: '開始',
    end: '終了'
  },
  gallery: {
    label: 'ギャラリー',
    item: '{total} 枚中 {index} 枚目',
    previous: '前の画像',
    next: '次の画像'
  },
  image: { unavailable: '画像を表示できません', preview: '画像を拡大' },
  chart: {
    label: 'グラフ',
    size: 'サイズ',
    title: 'ラベル',
    start: '開始',
    end: '終了',
    summary: 'データ点: {count}。範囲: {min}〜{max}。',
    summarySecondary: '第2軸のデータ点: {count}。範囲: {min}〜{max}。',
    exportCsv: 'CSVをエクスポート',
    exportNamed: '{name}をCSVでエクスポート'
  },
  panes: { handle: 'ペインのサイズを変更' },
  scroll: { label: 'スクロールできる領域', previous: '前へスクロール', next: '次へスクロール' },
  breadcrumb: {
    label: 'パンくずリスト',
    expand: '省略された階層を表示'
  },
  anchor: { label: 'このページの内容' },
  transfer: {
    source: '未選択',
    target: '選択済み',
    toTarget: '選択済みに移動',
    toSource: '未選択に戻す',
    search: '検索',
    selectAll: 'すべて選択',
    empty: '項目がありません',
    moved: '{list}に{count}件移動しました'
  },
  command: {
    label: 'コマンドパレット',
    search: 'コマンドを入力または検索…',
    empty: 'コマンドが見つかりません'
  },
  combobox: {
    empty: '一致する項目がありません',
    remove: '{label} を削除',
    add: '「{label}」を追加',
    open: '開く',
    search: '検索'
  },
  toast: {
    label: '通知'
  },
  overlay: {
    label: '読み込み中'
  },
  window: {
    minimize: '最小化',
    maximize: '最大化',
    restore: '元のサイズに戻す',
    resize: 'ウィンドウのサイズを変更',
    resizeHint: '矢印キーでウィンドウのサイズを変更します'
  },
  layout: {
    skipToContent: '本文へスキップ',
    sidebar: 'サイドバー',
    openSidebar: 'サイドバーを開く',
    closeSidebar: 'サイドバーを閉じる',
    resizeSidebar: 'サイドバーの幅を変更'
  },
  code: {
    code: 'コード',
    copy: 'コピー',
    copied: 'コピーしました',
    copyFailed: 'コピーできません',
    raw: '元のまま',
    prompt: 'プロンプト'
  },
  steps: {
    previous: '前へ',
    next: '次へ',
    done: '完了',
    skip: 'スキップ',
    restart: '最初から',
    completed: 'すべての手順が完了しました',
    steps: '手順',
    position: '{total} 件中 {index} 件目',
    step: '手順 {index}: {title}'
  },
  otp: {
    slot: '{total} 文字中 {index} 文字目'
  },
  file: {
    title: 'ここにファイルをドロップするか、クリックして選択',
    remove: '{name} を削除'
  },
  timeline: {
    complete: '完了',
    upcoming: '未着手'
  },
  run: {
    pending: '待機中',
    running: '実行中',
    success: '完了',
    error: '失敗'
  },
  tool: {
    arguments: '引数',
    result: '結果'
  },
  approval: {
    request: '許可が必要です',
    answered: '回答済み',
    low: 'リスク 低',
    medium: 'リスク 中',
    high: 'リスク 高'
  },
  reasoning: {
    thinking: '思考中…',
    thought: '{duration} 考えました',
    done: '思考を終えました'
  },
  context: {
    label: 'コンテキスト',
    input: '入力',
    output: '出力',
    reasoning: '推論',
    cached: 'キャッシュ',
    cost: '推定コスト',
    usage: '{max} 中 {used}'
  },
  sources: {
    title: '出典',
    citation: '出典 {index}'
  },
  prompt: {
    send: '送信',
    stop: '停止',
    drop: 'ここにファイルをドロップして添付'
  }
};
