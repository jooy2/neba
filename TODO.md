# TODO

What the component audit of 2026-12-17 left open. Everything else it found is fixed, and each fix is under `vNext` in the changelog of the package it changed.

## Describe both packages in the site's metadata

The home pages, the site description and the JSON-LD still describe a React-only library. The wording below is approved; apply it as written.

- `docs/en/index.md` and `docs/ko/index.md`, in the frontmatter:
  - `titleTemplate`
    - en: Components for React and Flutter
    - ko: React와 Flutter 컴포넌트 라이브러리
  - `description`
    - en: About 140 components for React and Flutter that already agree with each other. Accessible, dark-mode ready and typed, with one design language across both.
    - ko: 서로 어울리는 React·Flutter 컴포넌트 140여 개. 두 패키지가 같은 디자인 언어를 쓰고, 접근성과 다크 모드, 타입을 갖췄습니다.
  - `hero.text`
    - en: Every piece a screen needs, in React and Flutter
    - ko: React와 Flutter 화면에 필요한 것이 전부 들어 있습니다
  - `hero.tagline`
    - en: About 140 components that look and behave alike in both packages. One install, and no theme to assemble.
    - ko: 두 패키지에서 생김새와 동작이 이미 맞춰진 컴포넌트 140여 개. 설치 한 번이면 되고 테마를 따로 짤 필요가 없습니다.
- `docs/.vitepress/config.ts`, the `description` in `vitePressI18nConfig`:
  - en: A UI component library for React and Flutter — buttons, fields, menus, dialogs, tables, charts and much more — accessible and themeable, with one prop vocabulary and a translucent acrylic design language shared by both. Typed, with dark mode built in.
  - ko: 버튼, 입력란, 메뉴, 대화상자, 테이블, 차트 등을 아우르는 React와 Flutter용 UI 컴포넌트 라이브러리입니다. 접근성을 갖췄고 테마를 바꿀 수 있으며, 두 패키지가 하나의 prop 어휘와 반투명한 아크릴 디자인 언어를 공유합니다. 타입과 다크 모드가 기본으로 들어 있습니다.
- `docs/.vitepress/config.ts`, `structuredData`: `programmingLanguage: ['TypeScript', 'Dart']`, `runtimePlatform: ['React', 'Flutter']`, and `https://pub.dev/packages/neba` in `sameAs` beside the npm page.

The tagline drops "one line of CSS", which only the React package needs. Both packages have 141 component folders, so "about 140" holds for each. `transformHead` runs only in a build, so check the result by reading `docs-dist/index.html` and `docs-dist/ko/index.html` after `npm run build`.

## Proposed, not decided

- **The rest of the home page speaks for React alone.** The features "TypeScript first" and "Dark mode built in" (one class on an ancestor), and the "Why Neba" cards "Tested in a real browser", "Runs wherever React runs" and "Only what you import" (ESM and tree-shaking) are true of the React package only. Draft wording that holds for both, or marks which package a claim is about, and show it to the maintainer before it lands.
- **A Flutter table inside an intrinsic-width parent.** `NebaTable`'s sideways scroll, added by the audit, wraps the table in a `LayoutBuilder`, which does not answer intrinsic-width queries, so a table inside an `IntrinsicWidth` or an auto-sized grid track asserts. `NebaDataTable` has the same limit. A table that takes no press also offers no keyboard path to the columns past the edge. Decide whether to support both or to document them.
- **The bundle budgets.** After the audit several scenarios are 0.1 to 0.3 kB inside the 2% that `npm run size` allows: LineChart is 18.4 kB on a budget of 18.1, every export 324.9 on 323.2, and `neba/a2ui` 98.6 on 97.7. The next addition to any of them fails the check. Decide whether to record the audit's growth with `npm run size:update`, and update the table in `packages/react/CLAUDE.md` and the figures in `README.md` with it.
- **Breaking changes in the next release.** The `vNext` changelogs list these under Changed, and each can break a caller's code or tests: a share chart counts a negative value as 0; a chart's hidden table and CSV name the value axis in their column headings; a chart's export button is named after the chart ("Export Sessions as CSV"); and the A2UI adapter no longer loads a picture whose scheme is not `http`, `https` or `data:image/`. Decide before cutting the next version whether they move to Breaking changes and make it a major.
