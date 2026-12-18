---
layout: home

title: Neba
titleTemplate: React와 Flutter 컴포넌트 라이브러리
description: 서로 어울리는 React·Flutter 컴포넌트 140여 개. 두 패키지가 같은 디자인 언어를 쓰고, 접근성과 다크 모드, 타입을 갖췄습니다.

hero:
  name: Neba
  text: React와 Flutter 화면에 필요한 것이 전부 들어 있습니다
  tagline: 두 패키지에서 생김새와 동작이 이미 맞춰진 컴포넌트 140여 개. 설치 한 번이면 되고 테마를 따로 짤 필요가 없습니다.
  actions:
    - theme: brand
      text: 시작하기
      link: /ko/guide/getting-started
    - theme: alt
      text: 모든 컴포넌트
      link: /ko/components/
    - theme: alt
      text: 예제
      link: /ko/examples/overview
  image:
    src: /logo-32.png
    alt: Neba

features:
  - title: 컴포넌트 140여 개
    details: 버튼과 입력부터 Dialog, Table, DatePicker, Toast와 차트까지. 화면 하나를 끝까지 만들 수 있습니다.
    link: /ko/components/
    linkText: 훑어보기
  - title: 두 언어 모두 타입 지원
    details: npm 패키지에는 TypeScript 선언이 들어 있고 Dart 패키지는 처음부터 타입이 있어, 에디터가 prop 이름과 받을 수 있는 값을 먼저 알려 줍니다.
  - title: 다크 모드 기본
    details: 시스템 설정을 따르고, provider 하나로 라이브러리 전체를 어느 쪽으로든 바꿀 수 있습니다. 색을 다시 지정할 일이 없습니다.
  - title: 하나의 공용 어휘
    details: size, color, variant, density, elevation. md는 어느 컴포넌트에서든 같은 md입니다.
    link: /ko/design/prop-conventions
    linkText: Prop 규약
---

## Neba를 쓰는 이유

<div class="neba-why">
  <div class="neba-why-card">
    <h3>변경마다 검증</h3>
    <p>모든 컴포넌트에 테스트가 함께 들어 있습니다. React 패키지는 세 가지 브라우저 엔진에서, Flutter 패키지는 지원하는 가장 오래된 버전과 최신 버전에서 실행하고, 각각 세 가지 OS를 거칩니다.</p>
  </div>
  <div class="neba-why-card">
    <h3>접근성이 기본값</h3>
    <p>role과 label, 키보드 조작, focus 관리가 컴포넌트 안에 들어 있습니다.</p>
  </div>
  <div class="neba-why-card">
    <h3>한 디자인, 두 패키지</h3>
    <p>두 패키지가 같은 토큰과 같은 prop을 쓰고, 토큰이 어긋나면 테스트가 빌드를 멈춥니다.</p>
  </div>
  <div class="neba-why-card">
    <h3>앱이 도는 곳이면 어디서나</h3>
    <p>React 패키지는 웹(서버 렌더링 포함), 하이브리드 앱, Electron에서 돌고, Flutter 패키지는 iOS, Android, 웹, 데스크톱에서 돕니다.</p>
  </div>
  <div class="neba-why-card">
    <h3>쓰는 것만 번들에</h3>
    <p>npm 패키지는 ESM이라 tree shaking이 되고, Flutter 릴리스 빌드는 한 번도 그리지 않는 위젯을 빼고 만듭니다. 다섯 개를 쓰는 앱은 다섯 개만 싣습니다.</p>
  </div>
  <div class="neba-why-card">
    <h3>에이전틱 코딩에 적합</h3>
    <p>prop 이름이 일관되고 컴포넌트마다 같은 형식의 문서가 있어, AI 에이전트가 추측할 일이 적습니다.</p>
  </div>
</div>

## 직접 만져 보기

스크린샷이 아닙니다. 입력해 보고, 저장을 눌러 보세요.

<Demo src="showcase/app" />

[시작하기](./guide/getting-started)에서 설치가 한 페이지로 끝납니다. 컴포넌트별 prop과 예시는 [컴포넌트](./components/)에, 위 화면의 블록별 설명은 [예제](./examples/overview)에 있습니다.
