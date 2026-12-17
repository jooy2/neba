/**
 * Vietnamese.
 *
 * Registered rather than shipped, so a project that says nothing about
 * languages carries none of them:
 *
 * ```ts
 * import { registerMessages, vi } from 'neba/locales';
 *
 * registerMessages('vi', vi);
 * ```
 */

import type { NebaLocale } from '../internal/i18n.js';

export const vi: NebaLocale = {
  action: {
    close: 'Đóng',
    dismiss: 'Bỏ qua',
    clear: 'Xóa',
    remove: 'Gỡ bỏ',
    removeLabel: 'Gỡ bỏ {label}'
  },
  confirm: {
    confirm: 'Xác nhận',
    cancel: 'Hủy'
  },
  link: { newTab: '(mở trong tab mới)' },
  spoiler: {
    reveal: 'Hiện nội dung',
    hide: 'Ẩn',
    notice: 'Có thể chứa nội dung tiết lộ'
  },
  chat: {
    sending: 'Đang gửi',
    sent: 'Đã gửi',
    delivered: 'Đã nhận',
    read: 'Đã xem',
    failed: 'Chưa gửi được',
    typing: 'Đang nhập…'
  },
  empty: { title: 'Không có gì ở đây' },
  table: {
    search: 'Tìm kiếm',
    selectAll: 'Chọn tất cả các hàng',
    selectRow: 'Chọn hàng',
    rowsPerPage: 'Số hàng mỗi trang',
    range: '{start}–{end} trên {total}',
    selected: 'Đã chọn {count}',
    empty: 'Không có dữ liệu',
    exportCsv: 'Xuất CSV',
    noGroup: 'Không có nhóm',
    resizeColumn: 'Đổi độ rộng {column}',
    sortAscending: 'sắp xếp thứ {order}, tăng dần',
    sortDescending: 'sắp xếp thứ {order}, giảm dần'
  },
  color: {
    area: 'Độ bão hòa và độ sáng',
    areaValue: 'Độ bão hòa {saturation}, độ sáng {brightness}',
    hue: 'Sắc độ',
    alpha: 'Độ mờ đục',
    value: 'Giá trị màu',
    swatches: 'Màu dựng sẵn',
    clear: 'Xóa',
    empty: 'Chọn màu'
  },
  rating: {
    label: 'Đánh giá',
    value: '{value} trên {max}',
    empty: 'Chưa đánh giá'
  },
  slider: {
    rangeStart: '{value} đầu khoảng',
    rangeEnd: '{value} cuối khoảng'
  },
  number: {
    increase: 'Tăng',
    decrease: 'Giảm'
  },
  pagination: {
    label: 'Phân trang',
    page: 'Trang {page}',
    status: 'Trang {page} trên {total}',
    previous: 'Trang trước',
    next: 'Trang sau',
    first: 'Trang đầu',
    last: 'Trang cuối'
  },
  carousel: {
    label: 'Băng chuyền',
    slide: 'Trang chiếu {index} trên {total}',
    previous: 'Trang chiếu trước',
    next: 'Trang chiếu sau',
    pause: 'Tạm dừng trình chiếu',
    play: 'Phát trình chiếu'
  },
  picker: {
    previousMonth: 'Tháng trước',
    nextMonth: 'Tháng sau',
    previousYear: 'Năm trước',
    nextYear: 'Năm sau',
    previousYears: 'Các năm trước',
    nextYears: 'Các năm sau',
    chooseMonth: 'Chọn tháng',
    chooseYear: 'Chọn năm',
    today: 'Hôm nay',
    thisMonth: 'Tháng này',
    thisYear: 'Năm nay',
    now: 'Bây giờ',
    clear: 'Xóa',
    done: 'Xong',
    hour: 'Giờ',
    minute: 'Phút',
    second: 'Giây',
    meridiem: 'SA/CH',
    start: 'Bắt đầu',
    end: 'Kết thúc'
  },
  gallery: {
    label: 'Thư viện ảnh',
    item: 'Ảnh {index} trên {total}',
    previous: 'Ảnh trước',
    next: 'Ảnh tiếp theo'
  },
  image: { unavailable: 'Không tải được hình ảnh', preview: 'Phóng to hình ảnh' },
  chart: {
    label: 'Biểu đồ',
    size: 'Kích thước',
    title: 'Nhãn',
    start: 'Bắt đầu',
    end: 'Kết thúc',
    summary: 'Điểm dữ liệu: {count}. Phạm vi: từ {min} đến {max}.',
    summarySecondary: 'Trên trục phụ, điểm dữ liệu: {count}. Phạm vi: từ {min} đến {max}.',
    exportCsv: 'Xuất CSV',
    exportNamed: 'Xuất {name} dưới dạng CSV'
  },
  panes: { handle: 'Đổi kích thước ngăn' },
  scroll: { label: 'Nội dung cuộn được', previous: 'Cuộn lùi lại', next: 'Cuộn tới' },
  breadcrumb: {
    label: 'Đường dẫn',
    expand: 'Hiện các bước đã ẩn'
  },
  anchor: { label: 'Trên trang này' },
  transfer: {
    source: 'Có sẵn',
    target: 'Đã chọn',
    toTarget: 'Chuyển sang đã chọn',
    toSource: 'Trả về có sẵn',
    search: 'Tìm kiếm',
    selectAll: 'Chọn tất cả',
    empty: 'Không có gì ở đây',
    moved: 'Đã chuyển sang {list}: {count}'
  },
  command: {
    label: 'Bảng lệnh',
    search: 'Nhập lệnh hoặc tìm kiếm…',
    empty: 'Không tìm thấy lệnh'
  },
  combobox: {
    empty: 'Không có kết quả',
    remove: 'Gỡ bỏ {label}',
    add: 'Thêm “{label}”',
    open: 'Mở',
    search: 'Tìm kiếm'
  },
  toast: {
    label: 'Thông báo'
  },
  overlay: {
    label: 'Đang tải'
  },
  window: {
    minimize: 'Thu nhỏ',
    maximize: 'Phóng to',
    restore: 'Khôi phục',
    resize: 'Thay đổi kích thước cửa sổ',
    resizeHint: 'Dùng các phím mũi tên để đổi kích thước cửa sổ'
  },
  layout: {
    skipToContent: 'Chuyển đến nội dung',
    sidebar: 'Thanh bên',
    openSidebar: 'Mở thanh bên',
    closeSidebar: 'Đóng thanh bên',
    resizeSidebar: 'Thay đổi kích thước thanh bên'
  },
  code: {
    code: 'Mã',
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    copyFailed: 'Không sao chép được',
    raw: 'Thô',
    prompt: 'Dấu nhắc'
  },
  steps: {
    previous: 'Trước',
    next: 'Tiếp',
    done: 'Xong',
    skip: 'Bỏ qua',
    restart: 'Bắt đầu lại',
    completed: 'Đã hoàn tất mọi bước',
    steps: 'Các bước',
    position: '{index} trên {total}',
    step: 'Bước {index}: {title}'
  },
  otp: {
    slot: 'Ký tự {index} trên {total}'
  },
  file: {
    title: 'Thả tệp vào đây hoặc nhấp để chọn tệp',
    remove: 'Gỡ bỏ {name}'
  },
  timeline: {
    complete: 'Đã hoàn thành',
    upcoming: 'Sắp tới'
  },
  run: {
    pending: 'Đang chờ',
    running: 'Đang chạy',
    success: 'Hoàn tất',
    error: 'Thất bại'
  },
  tool: {
    arguments: 'Đối số',
    result: 'Kết quả'
  },
  approval: {
    request: 'Cần quyền',
    answered: 'Đã trả lời',
    low: 'Rủi ro thấp',
    medium: 'Rủi ro trung bình',
    high: 'Rủi ro cao'
  },
  reasoning: {
    thinking: 'Đang suy nghĩ…',
    thought: 'Đã suy nghĩ trong {duration}',
    done: 'Đã suy nghĩ xong'
  },
  context: {
    label: 'Ngữ cảnh',
    input: 'Đầu vào',
    output: 'Đầu ra',
    reasoning: 'Suy luận',
    cached: 'Bộ nhớ đệm',
    cost: 'Chi phí ước tính',
    usage: '{used} trên {max}'
  },
  sources: {
    title: 'Nguồn',
    citation: 'Nguồn {index}'
  },
  prompt: {
    send: 'Gửi',
    stop: 'Dừng',
    drop: 'Thả tệp vào đây để đính kèm'
  }
};
