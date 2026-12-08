---
title: 시작하기
order: 1
---

# 시작하기

::: fw react

Neba는 React 컴포넌트 라이브러리입니다. 동작과 접근성은 [Base UI](https://base-ui.com) 프리미티브가, 스타일은 [Tailwind CSS](https://tailwindcss.com) v4가 담당합니다. Tailwind는 이 패키지를 빌드할 때만 쓰이므로 프로젝트에 따로 설치할 필요는 없습니다.

:::

::: fw flutter

Neba는 Flutter 패키지로도 제공됩니다. 디자인 언어와 prop 이름은 React 패키지와 같습니다. `package:flutter/widgets.dart`만으로 만들고 의존성이 없어서, Material 앱과 Cupertino 앱, `WidgetsApp`만 쓰는 앱 어디에나 넣을 수 있습니다. 이 사이트의 컴포넌트는 모두 두 패키지에 있고, Dart에서는 이름 앞에 `Neba`가 붙습니다(`Button`은 `NebaButton`). 두 패키지의 prop 이름이 다르면 컴포넌트 페이지에 적어 두었습니다.

:::

## 설치

::: fw react

```bash
npm install neba
```

`react`와 `react-dom`은 peer dependency이며 **React 18 또는 19**를 받습니다. 프로젝트에 이미 있다면 그 사본을 그대로 쓰고, 없다면 npm 7 이상이 알아서 함께 설치합니다. 그 외의 의존성은 패키지가 직접 가져옵니다.

:::

::: fw flutter

`pubspec.yaml`에 패키지를 추가합니다.

```yaml
dependencies:
  neba: ^1.21.0
```

**Flutter 3.41** 이상이 필요하고, 그 밖의 의존성은 없습니다. 패키지가 쓰는 것은 Flutter SDK뿐입니다.

:::

::: fw react

## 스타일시트 연결

CSS 진입점에 한 줄을 추가하면 끝입니다.

```css
@import 'neba/styles.css';
```

번들러가 CSS를 처리한다면 진입 모듈에서 그냥 import 해도 됩니다.

```ts
import 'neba/styles.css';
```

`neba/styles.css`는 **완성된 CSS**입니다. 디자인 토큰(색·반경·입체·모션), `.neba-glow` 레이어, 컴포넌트가 쓰는 유틸리티 클래스의 실제 규칙, 그리고 최소한의 reset이 모두 들어 있습니다. 빌드 설정도, PostCSS 플러그인도, `@source`도 필요 없습니다.

### 함께 들어 있는 reset

`neba/styles.css`에는 컴포넌트가 전제하는 전역 reset이 들어 있습니다. Tailwind의 Preflight를 컴포넌트에 실제로 필요한 만큼으로 줄인 것입니다. 문단의 글자 크기와 링크 모양은 그대로 두지만, 제목과 몇몇 margin은 바꿉니다. 바뀌는 항목은 아래 목록에 있습니다.

요소를 고르는 규칙은 모두 `:where()`로 감싸 **명시도가 0**입니다. 따라서 직접 쓴 `p { margin: 1rem }` 같은 타입 선택자 하나가 import 순서와 무관하게 언제나 우선합니다. 가상 요소는 `:where()` 안에 넣을 수 없어서 `::placeholder` 같은 가상 요소 규칙 몇 개는 타입 선택자 하나만큼의 명시도를 가집니다. 같은 가상 요소에 직접 쓴 규칙은 import보다 뒤에 오면 우선합니다. reset은 컴포넌트가 전제하는 최소한의 바탕일 뿐이며, 페이지 전체의 스타일을 정하지 않습니다.

다만 전역에 적용되므로, 이미 자체 마크업이 있는 페이지에 스타일시트를 넣으면 브라우저 기본값에 기대던 아래 항목이 바뀝니다.

- 모든 요소가 `border-box`가 됩니다.
- 제목, 문단, `blockquote`, `figure`, `pre`, `hr`의 margin이 없어지고, 제목은 주변 글자와 같은 크기와 굵기가 됩니다.
- `ul`, `ol`, `menu`의 마커와 들여쓰기가 없어집니다. Safari의 VoiceOver는 CSS로 마커를 없앤 목록을 목록으로 읽지 않으므로, 본문 속 목록이 목록으로 읽혀야 하면 `role="list"`를 붙이세요.
- 직접 쓴 `<button>`, `<input>`, `<select>`, `<textarea>`의 테두리와 배경이 없어지고 모서리가 각지게 됩니다.

되살리고 싶은 항목은 직접 CSS로 스타일을 주세요. 이미 Tailwind를 쓰는 프로젝트라면 reset이 없는 아래 경로를 쓰면 됩니다.

### 이미 Tailwind를 쓰고 있다면

프로젝트에 Tailwind v4가 이미 있다면 컴파일된 쪽 대신 토큰 시트를 가져오세요. 유틸리티가 두 번 생성되지 않고, 컴포넌트에 넘긴 `className`이 컴포넌트 자신의 클래스와 같은 pass에서 생성되므로 둘이 서로 순서를 가릴 수 있습니다. 다만 그것만으로 넘긴 쪽이 우선하지는 않습니다. 같은 속성을 다투는 두 utility 중 무엇이 적용될지는 Tailwind가 정한 순서에 달려 있으므로, 넘긴 값이 반드시 적용되어야 하면 important modifier(`h-8!`)를 쓰세요. [prop 규약](../design/prop-conventions)을 보세요.

```css
@import 'tailwindcss';
@import 'neba/tailwind.css';
```

| 줄 | 하는 일 |
| --- | --- |
| `@import 'tailwindcss'` | Tailwind 본체 |
| `@import 'neba/tailwind.css'` | 디자인 토큰, `.neba-glow` 레이어, 그리고 패키지를 등록하는 `@source` |

`neba/styles.css`를 `neba/tailwind.css` 대신 쓰거나 함께 import하지 마세요. Tailwind v4는 프로젝트의 utility를 cascade layer 안에 넣고, 컴파일된 시트의 규칙은 layer 밖에 있습니다. 그래서 같은 속성을 두고는 특정도와 상관없이 컴포넌트 자신의 규칙이 넘긴 class를 이깁니다. `Button`에 `className="px-10"`을 넘겨도 버튼의 원래 padding이 그대로 남고, `px-10!`처럼 important를 붙인 class만 적용됩니다.

이 경로에서도 `@source`를 직접 쓸 필요는 없습니다. 컴포넌트가 쓰는 클래스는 Tailwind 유틸리티이므로 Tailwind가 패키지의 컴파일된 파일까지 읽어야 하는데, 그 일은 `neba/tailwind.css`가 자기 안에 `@source '.'`를 선언해서 처리합니다. `@source`는 **그 줄이 쓰인 파일**을 기준으로 경로를 해석하고, 그 파일이 대상 파일들과 같은 `node_modules/neba/dist/`에 있기 때문입니다. 명시적으로 등록된 소스는 자동 탐지가 건너뛰는 `node_modules` 안에서도 스캔됩니다.

덕분에 **CSS 파일을 프로젝트 어디에 두어도 됩니다.** 직접 쓴 `@source '../node_modules/neba'`가 남아 있다면 지우세요. 그 경로는 CSS 파일이 정확히 한 단계 깊이에 있을 때만 맞습니다.

Vite 프로젝트에서는 Tailwind를 `@tailwindcss/vite`로 돌리세요. `@tailwindcss/postcss`를 쓰면 Vite가 PostCSS 플러그인보다 먼저 `@import`를 모두 펼쳐 넣기 때문에, `neba/tailwind.css` 안의 `@source`가 여러분의 CSS 파일을 기준으로 해석되고 컴포넌트의 클래스는 생성되지 않습니다. Vite에서 PostCSS 플러그인을 계속 써야 한다면, 여러분의 CSS 파일에서 `node_modules/neba/dist`를 가리키는 `@source`를 추가하세요. Vite 밖에서 파일을 쓰인 그대로 PostCSS에 넘기는 빌드라면 둘 다 필요 없습니다.

이 경로에는 reset이 포함되지 않습니다. Tailwind의 Preflight가 이미 그 역할을 하기 때문입니다.

:::

## 사용

::: fw react

```tsx
import { Button } from 'neba';

export default function App() {
  return <Button onClick={() => console.log('clicked')}>저장</Button>;
}
```

:::

::: fw flutter

```dart
import 'package:neba/neba.dart';

NebaProvider(
  defaults: const NebaDefaults(size: NebaSize.md),
  child: app,
)
```

위젯은 따로 설정하지 않아도 동작합니다. 위에 아무것도 없으면 색은 플랫폼의 밝기를 따릅니다. 하위 트리 전체의 기본값, 고정 색 구성, 쓰기 방향, 제품 고유의 색은 `NebaProvider`에서 정합니다.

:::

::: fw react

## Next.js와 React Server Components

**Neba의 모든 컴포넌트에는 `'use client'`가 붙어 있습니다.** Server Component에서 그대로 import해 쓸 수 있고, 따로 감싸는 wrapper도 `transpilePackages` 설정도 필요하지 않습니다.

```tsx
// app/page.tsx — Server Component
import { Button, Card } from 'neba';

export default function Page() {
  return (
    <Card>
      <Button>Save</Button>
    </Card>
  );
}
```

directive가 표시하는 것은 경계이지 페이지가 아닙니다. 위 페이지는 그대로 Server Component로 남고, 브라우저로 내려가는 것은 거기서 render한 컴포넌트뿐입니다.

그 경계에 걸리는 일반적인 규칙은 그대로 적용됩니다. **prop은 경계를 넘지만 함수는 넘지 못합니다.** Server Component 안에서 정의한 handler는 Neba 컴포넌트에 넘길 수 없습니다.

```tsx
// ✗ Event handlers cannot be passed to Client Component props
<Button onClick={() => save()}>Save</Button>
```

다른 컴포넌트를 쓸 때와 마찬가지로, 상호작용하는 부분은 `'use client'`로 시작하는 자신의 module에 두면 됩니다.

stylesheet는 root layout에서 한 번만 import합니다.

```tsx
// app/layout.tsx
import 'neba/styles.css';
```

의도적으로 client module이 **아닌** 것이 둘 있습니다. `neba` barrel과 `neba/locales`입니다. barrel은 re-export만 하므로 Server Component가 import하면 별도의 경계가 생기는 대신 뒤에 있는 컴포넌트에 그대로 닿고, `registerMessages`는 어디서든 호출할 수 있는 평범한 함수로 남습니다. 다만 컴포넌트는 render하는 시점에 등록된 언어를 읽고 그 render는 서버에서 한 번, 브라우저에서 한 번 일어나므로, 등록은 client graph에 속한 module에서 하세요.

```tsx
// app/neba-locale.tsx
'use client';

import { registerMessages, ko } from 'neba/locales';

registerMessages('ko', ko);

export function NebaLocale({ children }: { children: React.ReactNode }) {
  return children;
}
```

이 컴포넌트로 `app/layout.tsx`에서 앱을 감싸면 됩니다.

### 그 밖의 환경

`'use client'`는 파일 맨 위에 있는 문자열입니다. Server Components를 구현하지 않는 bundler(Vite, webpack, Remix, Astro, Parcel, 순수 React)는 이를 무시하므로, 위 내용이 그런 프로젝트에서의 동작을 바꾸지는 않습니다. 언어는 서버 렌더링과 브라우저가 함께 불러오는 모듈(둘이 같이 import하는 entry 같은 곳)에서 등록하세요. 그래야 두 쪽이 같은 문구를 그립니다.

## 서버 렌더링

페이지를 서버에서 렌더링하면 React는 브라우저에서 그 결과를 hydrate하면서, 두 쪽이 같은 것을 그렸다고 기대합니다. 몇 가지만 지키면 이 기대가 어긋나지 않습니다.

**`locale`을 넘기세요.** 날짜나 숫자를 쓰는 컴포넌트에 `locale`이 없으면, 서버와 hydration 중에는 `en-US`로 쓰고 그 직후 읽는 사람의 언어로 바꿉니다. 페이지를 버리고 다시 그리는 일은 없지만, 글자가 나타난 직후 한 번 바뀝니다. 독자의 언어가 날짜를 더 길게 쓰면 그 순간 date picker 필드가 넓어지고 옆에 놓인 컨트롤도 밀립니다. `NebaProvider`로 처음부터 모든 컴포넌트에 같은 언어를 주세요. 그러면 각 컴포넌트가 hydration 직후 한 번 더 렌더링하는 일도 없어집니다.

```tsx
<NebaProvider defaults={{ locale: 'ko-KR' }}>{children}</NebaProvider>
```

**시간대를 확인하세요.** `locale`은 언어를 정할 뿐 시계를 정하지 않습니다. `Date`는 그것을 렌더링하는 환경의 시간대로 쓰이므로, UTC 서버와 로스앤젤레스의 독자는 `2026-03-03T00:00Z`가 며칠인지 다르게 봅니다. 두 쪽의 시간대가 다를 수 있다면 차트의 categories를 직접 포맷한 문자열로 넘기거나, 그 날짜는 브라우저에서만 렌더링하세요.

**한 주의 시작 요일을 정하세요.** Calendar와 date picker는 한 주가 무슨 요일에 시작하는지 브라우저에 묻는데, 오래된 브라우저는 답하지 못합니다. 서버에서 렌더링하는 페이지에는 `weekStartsOn`을 넘기세요.

**차트에는 `initialWidth`를 주세요.** 차트는 픽셀 단위로 배치되는데 서버에는 잴 상자가 없어서, 서버에서 렌더링한 차트는 페이지가 hydrate될 때까지 높이만 맞는 빈 상자입니다. 차트가 주로 보이는 너비를 넘기면 서버 HTML과 첫 화면에 그림이 들어가고, 페이지가 실행되면 잰 너비로 다시 그립니다. 그림만큼 HTML이 커지므로 독자가 처음 보는 차트에만 쓰세요.

**첫 화면에는 `trigger="mount"`를 쓰세요.** `trigger`가 `"visible"`, `"hover"`, `"manual"`인 `Animate*` 컴포넌트는 페이지가 실행되고 trigger가 일어날 때까지 첫 프레임에서 기다리는데, 그 프레임은 대개 보이지 않습니다. 그동안 감싼 내용은 페이지에서 가장 큰 그림이 될 수 없습니다. 기본값인 `"mount"`는 스크립트 없이 첫 화면부터 재생됩니다.

**`Shortcut`에 플랫폼을 알려 주세요.** `os="auto"`이면 서버는 Windows 키를 그리고, Mac에서는 hydration 때 Mac 키로 바뀌면서 뒤의 글자가 밀립니다. 요청의 `User-Agent`에서 플랫폼을 읽어 `os`로 넘기세요.

**색 스킴은 React보다 먼저 쓰세요.** `colorSchemeScript()`는 일반 함수라서, root layout이 Server Component여도 호출할 수 있습니다. 이 스크립트는 React가 hydrate하기 전에 `<html>`에 속성과 style을 쓰므로, React에 그 사실을 알려 두세요.

```tsx
// app/layout.tsx
import { colorSchemeScript } from 'neba';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: colorSchemeScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

`NebaProvider`에 준 `storageKey`, `defaultColorScheme`과 같은 값으로 호출하세요. 개발 빌드에서는 `<html>`에 이미 있는 스킴이 provider가 정한 스킴과 다르면 provider가 경고합니다.

**`dir`은 HTML에 넣으세요.** `NebaProvider`의 `direction`은 앱이 실행된 뒤에 `<html>`에 `dir`을 씁니다. 오른쪽에서 왼쪽으로 쓰는 페이지라면 서버가 보내는 HTML에 이미 `dir="rtl"`이 있어야 하고, 그렇지 않으면 첫 화면이 왼쪽에서 오른쪽으로 배치됩니다.

:::

## 다크 모드

::: fw react

기본값은 `prefers-color-scheme`을 따릅니다. 강제로 고정하려면 아무 조상 요소에 클래스나 `data-theme`을 주면 됩니다.

```text
<html data-theme="dark">   <!-- 또는 --> <html class="dark">
```

라이트로 고정하려면 `data-theme="light"` 또는 `class="light"`을 씁니다. `.dark`는 Tailwind의 관례를 따르기 위해 함께 지원합니다.

:::

::: fw flutter

기본값은 플랫폼의 밝기를 따릅니다. 한쪽으로 고정하려면 `NebaProvider`에 `colorScheme`을 줍니다.

```dart
NebaProvider(colorScheme: NebaColorScheme.dark, child: app)
```

색 구성은 앱이 가진 값입니다. 사용자가 고른 값을 기억하는 일은 앱이 이미 쓰는 저장소로 하면 됩니다. 플랫폼의 고대비 설정을 켜면 반투명한 면이 모두 불투명해지며, 웹의 `prefers-reduced-transparency`와 같은 동작입니다.

:::

## <Fw react="브라우저 지원" flutter="플랫폼 지원" />

::: fw react

Chrome과 Edge 111, Firefox 113, Safari 16.4 이상을 지원합니다. 이 범위를 정하는 요소와 범위 안에서 달라지는 세부 표현은 [브라우저 지원](../browser-support)에 정리했습니다.

:::

::: fw flutter

Flutter 패키지는 widgets 계층만으로 그리기 때문에 Flutter 3.41 이상이 도는 곳이면 어디서나 동작합니다. 테스트는 Flutter 테스터에서 화면 없이 돌고, `examples/flutter`의 예시 앱은 iOS와 Android에서 실행합니다.

:::

## 다음으로

- [모든 컴포넌트](../components/): 배포된 컴포넌트를 한 페이지에서
- [예제](../examples/overview): 한 화면 안에서 함께 쓰인 모습
- [Prop 규약](../design/prop-conventions): 모든 컴포넌트가 공유하는 prop의 의미
- [디자인 언어](../design/design-language): 표면·색·모션이 왜 이렇게 생겼는지
