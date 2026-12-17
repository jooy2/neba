import { from, renamed, WIDGET, type PropRow } from './shared';

export default {
  PageLayout: [
    from('PageLayout', 'header', {
      type: `${WIDGET}?`,
      description: {
        ko: '위를 가로지르는 바. 보통 NebaHeader이며, 레이아웃은 그 position을 읽어 위에 붙잡아 둘지 정합니다. 다른 위젯은 sticky header처럼 붙잡습니다',
        en: 'The bar across the top, usually a NebaHeader, whose position the layout reads to decide whether it holds it at the top. Anything else is held there as a sticky header is'
      }
    }),
    from('PageLayout', 'footer', {
      type: `${WIDGET}?`,
      description: {
        ko: '끝의 시트. 보통 NebaFooter이거나 앱의 NebaBottomNavigation이며, 레이아웃은 둘 다 그 position을 읽습니다. 다른 위젯은 static footer처럼 페이지와 함께 스크롤됩니다',
        en: 'The sheet at the end, usually a NebaFooter, or the NebaBottomNavigation of an app; the layout reads the position of either. Anything else scrolls with the page as a static footer does'
      }
    }),
    from('PageLayout', 'sidebar', { type: `${WIDGET}?` }),
    from('PageLayout', 'endSidebar', { type: `${WIDGET}?` }),
    // The React rows add that a `fixed` bar spans the window whatever the
    // span says, which is the browser's and not true of the widgets.
    from('PageLayout', 'headerSpan', {
      type: 'NebaPageLayoutSpan',
      default: 'NebaPageLayoutSpan.full',
      description: {
        ko: 'header와 sidebar 중 어느 쪽이 위쪽 모서리를 차지하는지. full은 헤더가 전체 너비를 가로지르고 사이드바가 그 아래에서 시작하는 웹사이트 배치, content는 사이드바가 창 높이를 다 쓰고 헤더가 그 사이에 놓이는 애플리케이션 배치',
        en: 'Which of the header and the sidebars takes the top corner. full spans the whole width with the sidebars beginning underneath it, as a website does; content runs the sidebars the full height with the header between them, as an application does'
      }
    }),
    from('PageLayout', 'footerSpan', {
      type: 'NebaPageLayoutSpan',
      default: 'NebaPageLayoutSpan.full',
      description: {
        ko: 'footer에도 같은 것을 정하며, header와 따로 답할 수 있습니다. 전체 높이 레일을 쓰는 대시보드도 저작권 줄은 대개 콘텐츠 아래에 두기 때문입니다',
        en: 'The same question for the footer, and worth answering separately: a dashboard with a full-height rail still usually wants its copyright line under the content rather than under the rail'
      }
    }),
    from('PageLayout', 'scroll', {
      type: 'NebaPageLayoutScroll',
      default: 'NebaPageLayoutScroll.page',
      description: {
        ko: '무엇이 스크롤되는지. page는 페이지 전체가 스크롤되며 sticky header와 사이드바가 제자리를 지킵니다. content는 바 사이의 영역만 스크롤됩니다',
        en: 'What scrolls. page scrolls the whole page while a sticky header and the sidebars hold their places; content scrolls only the region between the bars'
      }
    }),
    from('PageLayout', 'height', {
      type: 'NebaPageLayoutHeight',
      default: 'NebaPageLayoutHeight.viewport',
      description: {
        ko: '레이아웃의 높이. viewport는 창 높이, auto는 부모가 정한 높이(미리보기나 큰 도구의 한 칸용), NebaPageLayoutHeight.pixels(320)은 그 논리 픽셀입니다',
        en: "How tall the layout is. viewport is the window's, auto is the one its parent bounds it to (a preview, a pane of a larger tool), and NebaPageLayoutHeight.pixels(320) is that many logical pixels"
      }
    }),
    from('PageLayout', 'collapseBelow', {
      type: 'NebaBreakpoint',
      default: 'NebaBreakpoint.md',
      description: {
        ko: '이 너비보다 좁아지면 사이드바가 열이 아니라 drawer가 되고, NebaSidebarTrigger가 그것을 여는 버튼이 됩니다. 어떤 너비도 그보다 좁지 않은 NebaBreakpoint.xs가 React의 none입니다',
        en: "The width below which the sidebars stop being columns and become drawers, with a NebaSidebarTrigger as the way to open them. NebaBreakpoint.xs, which no width is below, is React's none"
      }
    }),
    from('PageLayout', 'sidebarOpen', { type: 'bool?' }),
    from('PageLayout', 'defaultSidebarOpen', { type: 'bool' }),
    from('PageLayout', 'onSidebarOpenChange', { type: 'ValueChanged<bool>?' }),
    from('PageLayout', 'endSidebarOpen', { type: 'bool?' }),
    from('PageLayout', 'defaultEndSidebarOpen', { type: 'bool' }),
    from('PageLayout', 'onEndSidebarOpenChange', { type: 'ValueChanged<bool>?' }),
    from('PageLayout', 'skipLink', {
      type: 'bool',
      description: {
        ko: '포커스 순서의 맨 앞에 “본문으로 건너뛰기” 링크를 둡니다. focus를 받은 동안만 그려지고, 누르면 focus가 main 영역으로 갑니다',
        en: 'Puts a "Skip to content" link first in the focus order, drawn only while it holds the focus, which moves the focus to the main region'
      }
    }),
    from('PageLayout', 'skipLabel', { type: 'String?' }),
    from('PageLayout', 'main', {
      type: 'bool?',
      default: 'true',
      description: {
        ko: 'child를 main 영역에 넣고 앞에 skip link를 둘지. 다른 레이아웃의 본문 안에 있는 레이아웃은 따로 주지 않으면 꺼집니다. 화면의 main 영역은 하나여야 하기 때문입니다',
        en: "Whether the child is the main region with the skip link in front of it. Off by default for a layout inside another's content, since a screen has one main region"
      }
    }),
    from('PageLayout', 'locale', {
      type: 'Locale?',
      description: {
        ko: '레이아웃이 스스로 쓰는 단어의 언어. 안의 모든 NebaSidebar와 NebaSidebarTrigger가 물려받습니다. 기본값은 NebaProvider의 것, 그다음 앱의 locale입니다',
        en: "The language of the layout's own words, inherited by every NebaSidebar and NebaSidebarTrigger inside it. Defaults to NebaProvider's, then the app's"
      }
    }),
    from('PageLayout', 'color', { type: 'NebaColor', default: 'NebaColor.primary' }),
    {
      name: 'controller',
      type: 'ScrollController?',
      description: {
        ko: '스크롤되는 것, 곧 페이지나 본문의 controller',
        en: 'The controller of what scrolls: the page, or the content'
      }
    },
    renamed('PageLayout', 'children', 'child', { type: `${WIDGET}?` }),
    {
      name: 'slivers',
      type: 'List<Widget>?',
      description: {
        ko: 'child 대신 main 영역을 sliver로 받습니다. 행이 수천 개인 목록처럼 보일 때 만들어지는 내용에 씁니다. scroll이 content면 바 사이의 스크롤 뷰가 되고, page면 페이지의 스크롤 뷰 안에서 사이드바 사이에 놓입니다',
        en: "The main region as slivers, in place of child, for content built as it scrolls into view, such as a list of thousands of rows. With scroll at content they are the scroll view between the bars, and with page they are laid out in the page's scroll view between the sidebars"
      }
    }
  ]
} satisfies Record<string, PropRow[]>;
