/**
 * Korean.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, ko } from 'neba/locales';
 *
 * registerMessages('ko', ko);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const ko: NebaLocale = {
  action: {
    close: '닫기',
    dismiss: '알림 닫기',
    clear: '지우기',
    remove: '삭제',
    removeLabel: '{label} 삭제'
  },
  confirm: {
    confirm: '확인',
    cancel: '취소'
  },
  link: { newTab: '(새 창에서 열림)' },
  spoiler: {
    reveal: '내용 보기',
    hide: '숨기기',
    notice: '스포일러가 포함되어 있을 수 있습니다'
  },
  chat: {
    sending: '보내는 중',
    sent: '보냄',
    delivered: '전달됨',
    read: '읽음',
    failed: '전송 실패',
    typing: '입력 중…'
  },
  empty: { title: '내용이 없습니다' },
  table: {
    search: '검색',
    selectAll: '모든 행 선택',
    selectRow: '행 선택',
    rowsPerPage: '페이지당 행 수',
    range: '전체 {total}개 중 {start}–{end}',
    selected: '{count}개 선택됨',
    empty: '데이터 없음',
    exportCsv: 'CSV 내보내기',
    noGroup: '그룹 없음',
    resizeColumn: '{column} 너비 조절',
    sortAscending: '정렬 {order}순위, 오름차순',
    sortDescending: '정렬 {order}순위, 내림차순'
  },
  color: {
    area: '채도와 명도',
    areaValue: '채도 {saturation}, 명도 {brightness}',
    hue: '색상',
    alpha: '불투명도',
    value: '색상 값',
    swatches: '기본 색상',
    clear: '지우기',
    empty: '색상 선택'
  },
  rating: {
    label: '별점',
    value: '{max}점 만점에 {value}점',
    empty: '별점 없음'
  },
  slider: {
    rangeStart: '{value} 범위 시작',
    rangeEnd: '{value} 범위 끝'
  },
  number: {
    increase: '값 늘리기',
    decrease: '값 줄이기'
  },
  pagination: {
    label: '페이지 매기기',
    page: '{page}페이지',
    status: '전체 {total}페이지 중 {page}페이지',
    previous: '이전 페이지',
    next: '다음 페이지',
    first: '첫 페이지',
    last: '마지막 페이지'
  },
  carousel: {
    label: '캐러셀',
    slide: '전체 {total}장 중 {index}장',
    previous: '이전 슬라이드',
    next: '다음 슬라이드',
    pause: '슬라이드 쇼 일시정지',
    play: '슬라이드 쇼 재생'
  },
  picker: {
    previousMonth: '이전 달',
    nextMonth: '다음 달',
    previousYear: '이전 해',
    nextYear: '다음 해',
    previousYears: '이전 연도 묶음',
    nextYears: '다음 연도 묶음',
    chooseMonth: '월 선택',
    chooseYear: '연도 선택',
    today: '오늘',
    thisMonth: '이번 달',
    thisYear: '올해',
    now: '지금',
    clear: '지우기',
    done: '완료',
    hour: '시',
    minute: '분',
    second: '초',
    meridiem: '오전/오후',
    start: '시작',
    end: '종료'
  },
  gallery: {
    label: '갤러리',
    item: '전체 {total}장 중 {index}장',
    previous: '이전 이미지',
    next: '다음 이미지'
  },
  image: { unavailable: '이미지를 불러올 수 없습니다', preview: '이미지 확대' },
  chart: {
    label: '차트',
    size: '크기',
    title: '레이블',
    start: '시작',
    end: '끝',
    summary: '데이터 {count}개. 범위: {min}~{max}.',
    summarySecondary: '보조 축 데이터 {count}개. 범위: {min}~{max}.',
    exportCsv: 'CSV 내보내기',
    exportNamed: '{name} 데이터를 CSV로 내보내기'
  },
  panes: { handle: '패널 크기 조절' },
  scroll: { label: '스크롤 영역', previous: '뒤로 스크롤', next: '앞으로 스크롤' },
  breadcrumb: {
    label: '탐색 경로',
    expand: '숨겨진 단계 보기'
  },
  anchor: { label: '이 페이지의 내용' },
  transfer: {
    source: '선택 가능',
    target: '선택함',
    toTarget: '선택함으로 이동',
    toSource: '선택 가능으로 되돌리기',
    search: '검색',
    selectAll: '모두 선택',
    empty: '항목이 없습니다',
    moved: '{list}(으)로 {count}개를 옮겼습니다'
  },
  command: {
    label: '명령 팔레트',
    search: '명령을 입력하거나 검색하세요…',
    empty: '명령을 찾을 수 없습니다'
  },
  combobox: {
    empty: '일치하는 항목 없음',
    remove: '{label} 삭제',
    add: '“{label}” 추가',
    open: '열기',
    search: '검색'
  },
  toast: {
    label: '알림'
  },
  overlay: {
    label: '불러오는 중'
  },
  window: {
    minimize: '최소화',
    maximize: '최대화',
    restore: '이전 크기로 복원',
    resize: '창 크기 조절',
    resizeHint: '방향키로 창 크기를 조절합니다'
  },
  layout: {
    skipToContent: '본문으로 건너뛰기',
    sidebar: '사이드바',
    openSidebar: '사이드바 열기',
    closeSidebar: '사이드바 닫기',
    resizeSidebar: '사이드바 크기 조절'
  },
  code: {
    code: '코드',
    copy: '복사',
    copied: '복사됨',
    copyFailed: '복사할 수 없음',
    raw: '원본',
    prompt: '프롬프트'
  },
  steps: {
    previous: '이전',
    next: '다음',
    done: '완료',
    skip: '건너뛰기',
    restart: '처음으로',
    completed: '모든 단계를 마쳤습니다',
    steps: '단계',
    position: '{total}단계 중 {index}단계',
    step: '{index}단계: {title}'
  },
  otp: {
    slot: '{total}자리 중 {index}번째'
  },
  file: {
    title: '파일을 여기에 놓거나 클릭해 찾아보세요',
    remove: '{name} 삭제'
  },
  timeline: {
    complete: '완료',
    upcoming: '예정'
  },
  run: {
    pending: '대기 중',
    running: '실행 중',
    success: '완료',
    error: '실패'
  },
  tool: {
    arguments: '인자',
    result: '결과'
  },
  approval: {
    request: '권한이 필요합니다',
    answered: '응답함',
    low: '위험 낮음',
    medium: '위험 보통',
    high: '위험 높음'
  },
  reasoning: {
    thinking: '생각하는 중…',
    thought: '{duration} 동안 생각함',
    done: '생각을 마침'
  },
  context: {
    label: '컨텍스트',
    input: '입력',
    output: '출력',
    reasoning: '추론',
    cached: '캐시',
    cost: '예상 비용',
    usage: '{max} 중 {used}'
  },
  sources: {
    title: '출처',
    citation: '출처 {index}'
  },
  prompt: {
    send: '보내기',
    stop: '중지',
    drop: '파일을 여기에 놓아 첨부하세요'
  }
};
