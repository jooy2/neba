---
title: A2UI 카탈로그
order: 4
---

# A2UI 카탈로그

::: fw react

<p class="neba-lede">패키지에 A2UI 카탈로그와 그것을 그리는 렌더러가 함께 들어 있습니다. 카탈로그는 에이전트가 어떤 Neba 컴포넌트를 쓸 수 있는지 알려 주고, 어댑터는 에이전트가 써 보낸 것을 그 컴포넌트로 바꿉니다. 에이전트가 JSON으로 화면을 쓰면 여러분의 디자인 시스템으로 나옵니다.</p>

```ts
// 에이전트에게 건네는 것.
import catalog from 'neba/a2ui/catalog.json' with { type: 'json' };

// 에이전트가 써 보낸 것을 그리는 것.
import { createNebaCatalog } from 'neba/a2ui';
```

카탈로그는 스스로를 가리키는 주소에서도 받을 수 있습니다.

```
https://neba.cdget.com/a2ui/catalog.json
```

## A2UI가 무엇인지

[A2UI](https://a2ui.org)는 에이전트가 인터페이스를 JSON으로 서술하고 **호스트**가 자기 디자인 시스템으로 그것을 그리는 프로토콜입니다. 에이전트는 마크업도 CSS도 쓰지 않습니다. ID가 붙은 컴포넌트의 평평한 맵을 쓰고, 렌더러가 그 하나하나를 자기 디자인 시스템의 이름으로 바꿉니다.

카탈로그는 양쪽이 어휘를 맞추는 방법입니다. `catalogId`와 `components`, 렌더러가 실행할 `functions`, 그리고 독자가 아니라 모델을 위해 쓰인 `instructions`가 들어 있는 JSON Schema 파일 하나입니다. 레지스트리는 없습니다. `catalogId`는 URL처럼 생겼을 뿐인 식별자이고, 스펙은 그것이 어디를 가리킬 필요가 없다고 말합니다. 이 파일은 그래도 가리키며, 자기가 속한 minor 버전을 이름에 담습니다. `neba` 1.19의 카탈로그는 `https://neba.cdget.com/a2ui/1.19/catalog.json`이고 그 주소에서 제공되며, `/a2ui/catalog.json`은 언제나 가장 최근에 출시된 버전입니다. 에이전트에게는 설치한 어댑터와 맞는 사본을 건네세요. `neba/a2ui/catalog.json`이나 그 minor의 URL입니다. 다른 minor의 id를 지정한 화면은, 쓰인 적 없는 스키마로 그려지는 대신 어댑터가 거부합니다.

## 반쪽만 가져가도 됩니다

**`neba/a2ui/catalog.json`은 비용이 없습니다.** import하는 모듈이 아니라 에이전트에게 건네는 파일이며, 돌아온 결과를 이 라이브러리의 어댑터로 그릴지 직접 만든 렌더러로 그릴지는 여러분의 결정입니다. 카탈로그만 가져가면 연결은 여러분 몫입니다.

**`neba/a2ui`가 어댑터**이고, 이 라이브러리가 대신 설치해 주지 않는 패키지 셋이 필요합니다.

```bash
npm install @a2ui/react @a2ui/web_core zod
```

셋 다 **optional peer dependency**입니다. `neba/a2ui`가 `neba`에서 다시 export되지 않기 때문에 안전합니다. 번들러가 패키지를 훑을 때 여기까지 오지 않으므로, `Button`만 쓰고 A2UI를 들어 본 적 없는 프로젝트는 새로 해석할 것이 하나도 없습니다. 아래 import를 쓸 때만 딸려 옵니다. 이 셋을 external로 두면 어댑터는 gzip으로 약 97 kB입니다. 어댑터 자체의 코드는 약 32 kB이고, 나머지는 열여덟 개 컴포넌트 뒤의 Base UI입니다. 어댑터는 설명을 뺀 카탈로그 사본을 읽습니다. 렌더러는 모델에게 주는 설명을 읽지 않으므로, 에이전트가 읽는 파일이 페이지까지 따라오지 않습니다.

`zod`는 3.25 이상의 3.x든 4든 됩니다. 어댑터는 두 버전이 모두 `zod/v3`로 제공하는 Zod 3 API로 스키마를 만들고, Zod 4를 쓰는 프로젝트에서는 `@a2ui/web_core`가 자기 Zod 3을 따로 설치합니다. 그래서 프로젝트의 Zod 버전을 바꿀 필요가 없습니다.

```tsx
import { MessageProcessor } from '@a2ui/web_core/v1_0';
import { A2uiSurface, type ReactComponentImplementation } from '@a2ui/react/v0_9';
import { createNebaCatalog } from 'neba/a2ui';

const processor = new MessageProcessor<ReactComponentImplementation>([createNebaCatalog()]);

processor.processMessages(whateverTheAgentSent);

// …그리고 에이전트가 만든 화면을 하나씩 그립니다.
<A2uiSurface surface={surface} />;
```

타입 인자를 적어야 processor가 만든 화면을 `A2uiSurface`에 넘길 수 있습니다. `MessageProcessor`는 카탈로그에서 이 타입을 알아내지 않습니다. 어댑터가 그리는 메시지는 기본이 v1.0이고, 메시지마다 `"version": "1.0"`이 있어야 합니다. 에이전트가 `"version": "v0.9"`를 적은 v0.9 메시지를 보낸다면 `createNebaCatalog({ protocolVersion: 'v0.9' })`로 만드세요. `@a2ui/web_core`는 카탈로그와 다른 버전을 적은 메시지의 화면도, 버전을 적지 않은 메시지의 화면도 거부합니다. 화면은 카탈로그를 id로만 찾으므로 카탈로그 하나는 한 버전만 그리고, 그 카탈로그를 가진 processor도 마찬가지입니다. 에이전트가 두 버전을 모두 쓰는 host라면 버전마다 processor를 하나씩 두고, 메시지의 `version`에 맞는 processor에 넘기면 됩니다.

이게 전부입니다. 어댑터가 컴포넌트 열여덟 개와 함수 열네 개를 등록하고, 화면이 지정하는 `catalogId`는 에이전트에게 건넨 그 파일의 것입니다. 두 반쪽이 어긋날 수가 없습니다.

### 어댑터가 하는 일과 하지 않는 일

일은 렌더러가 합니다. 에이전트가 리터럴로 썼든 데이터 모델의 경로로 썼든 함수 호출로 썼든, 컴포넌트에 도착할 때는 이미 값으로 풀려 있습니다. 필드에 입력한 것은 값이 경로에 바인딩되어 있으면 데이터 모델에 되돌아가고, 리터럴이나 아무 값도 받지 않은 필드는 입력은 받되 자기 안에만 둡니다. 액션은 context까지 모아진 함수로 도착하며, `checks` 규칙은 데이터가 바뀔 때마다 다시 평가됩니다. 이 패키지가 보태는 것은 이름 바꾸기입니다. `Alert`의 `child`는 children이 되고 `Select`의 `options`는 `items`가 되고, `multiple` Select의 `values`는 `value`가 됩니다. 그리고 실패한 check의 메시지를 필드가 자기 오류를 그리는 자리에 넣습니다.

컴포넌트의 `accessibility`는 root에 이름이 없을 수 있는 곳에서만 읽습니다. `Flex`와 `Card`에서는 `label`이 root를 그 이름의 `group`으로 만들고, `Button`에서는 `text`가 없을 때만 이름이 됩니다. 버튼에 적힌 글자와 다른 이름은 음성으로 조작하는 사람이 부를 수 없기 때문입니다. `description`은 `Flex`, `Card`, `Button`, `Image`의 설명이 됩니다. 나머지 컴포넌트는 필드의 `label`, `Chip`의 글자, `Image`의 필수 `alt`처럼 그리는 prop으로 이미 이름을 얻으므로 이 값을 무시합니다.

`Image`와 `Avatar`의 `src`는 에이전트가 쓰고, `<img>`는 그려지는 순간 받은 주소에서 그림을 가져옵니다. 그래서 어댑터는 `http`, `https`, 상대 주소, 인라인 `data:image/`에서만 그림을 불러오고, 그 밖의 주소는 그림 없이 그립니다. `Image`는 비어 있고 `Avatar`는 이름의 머리글자를 보여 줍니다. `createNebaCatalog({ imageSource })`로 이 규칙을 직접 정할 수 있습니다. 함수는 `src`를 받아 불러올 주소를 돌려줍니다. 직접 운영하는 프록시 같은 다른 주소를 돌려줘도 되고, 거부하려면 `undefined`를 돌려줍니다. 기본 규칙은 `nebaImageSource`이므로 그 위에 조건을 더할 수 있습니다. 그림을 어느 호스트에서 받을지는 페이지가 정할 일이므로 Content Security Policy의 `img-src`도 함께 거세요.

```ts
import { createNebaCatalog, nebaImageSource } from 'neba/a2ui';

const catalog = createNebaCatalog({
  imageSource: (src) => {
    const kept = nebaImageSource(src);

    return kept && new URL(kept, location.href).host === 'images.example.com' ? kept : undefined;
  }
});
```

렌더러가 바인딩하는 Zod 스키마는 두 번 쓰지 않고 **로드 시점에 `catalog.json`에서 유도합니다.** 그게 핵심입니다. 손으로 쓴 거울은 언젠가 어긋나고, 어긋나는 쪽은 에이전트가 들어 본 적 없는 쪽입니다. 모델은 JSON이 허용하는 것을 정확히 쓰는데 렌더러가 그것을 거부하게 됩니다.

## 열여덟 개

표준 Basic Catalog는 컴포넌트가 열여덟 개이고 스스로를 "의도적으로 성기다"고 말합니다. 이 카탈로그도 열여덟 개이며, 그 숫자는 우연이 아니라 결정입니다. 모델은 138개짜리 목록에서 잘 고르지 못하고, 빠진 것들은 쓸모 있는 prop이 함수나 React 노드, render prop인 컴포넌트들입니다. JSON Schema가 아예 서술할 수 없는 것들입니다.

| 그룹 | 컴포넌트 |
| --- | --- |
| 레이아웃과 표면 | `Flex` `Card` `Divider` `Alert` |
| 표시 | `Typography` `Image` `Chip` `Avatar` `Statistic` `DataList` |
| 입력 | `Button` `TextField` `NumberField` `Checkbox` `Switch` `RadioGroup` `Select` `Slider` |

가장 눈에 띄게 빠진 것은 `Table`이고, 규칙을 가장 잘 보여 주는 예이기도 합니다. Table의 열은 render 함수를 든 객체라서, 카탈로그 항목을 만들려면 컴포넌트가 이미 가진 스키마가 아니라 어댑터가 새로 지어낸 스키마를 써야 합니다.

이름은 Basic Catalog의 것이 아니라 Neba 자신의 것입니다. 그래야 여러분 쪽의 연결이 번역이 아니라 조회가 됩니다.

## 모델에게 하는 말

`instructions`는 스펙이 디자인 지침을 위해 비워 둔 필드이고, 독자가 아니라 모델을 위해 씁니다. 이 카탈로그의 것은 그 말이 없으면 화면이 틀리는 네 가지를 말합니다.

- **여백을 가진 것이 없습니다.** 두 컴포넌트는 `Flex` 안에서만 나란히 놓이고, 사이 간격은 그 `Flex`의 `spacing`입니다.
- **색은 의미입니다.** 여섯 계열이 각각 무언가를 뜻합니다. `danger`는 실패한 것과 파괴하는 것을 위한 것이고, 어느 것도 화면을 다채롭게 만드는 수단이 아닙니다. 한 화면에 `solid` 컨트롤은 하나입니다.
- **사다리는 하나입니다.** `size`는 어디서나 같은 다섯 단계라 컨트롤이 한 줄에 맞춰 섭니다.
- **필드는 자기 말을 들고 있습니다.** `TextField`는 자기 라벨과 자기 오류 메시지를 그립니다. 그 위의 `Typography`는 두 번째 라벨이고, 아래의 것은 필드가 모르는 오류입니다.

## 함수

열네 개이며, 스펙 자신의 이름과 호출 형태를 그대로 씁니다. `required`, `length`, `regex`, `numeric`, `email`, `formatString`, `formatNumber`, `formatCurrency`, `formatDate`, `pluralize`, `openUrl`, `and`, `or`, `not`.

함수를 선언한다는 것은 렌더러가 그것을 구현한다는 주장입니다. 다섯은 값을 검사하고, 셋은 각각 `Intl` 호출 하나이며, `formatString`과 `formatDate`는 문자열을 만들고, 셋은 불 연산입니다. 페이지에 무언가를 하는 것은 `openUrl` 하나뿐입니다. 그래서 그것만 `rendererOnly`이고 사용자 활성화를 요구한다고 선언되어 있습니다. 어댑터는 두 번째 조건을 지킵니다. 누름을 처리하는 동안에만 주소를 열므로, 에이전트가 라벨에 적은 호출은 라벨을 그릴 때 아무 일도 하지 않습니다. `navigator.userActivation`이 없는 브라우저(120 이전의 Firefox)에서는 이를 팝업 차단기에 맡깁니다.

`formatNumber`, `formatCurrency`, `formatDate`, `pluralize`는 카탈로그를 만들 때 준 언어로 씁니다. `formatDate`에서는 `MMM d, yyyy` 같은 TR35 패턴 안의 달과 요일 이름이 그 언어로 나옵니다. `createNebaCatalog({ locale: 'ko' })`처럼 `NebaProvider`에 준 `locale`을 그대로 넘기세요. 넘기지 않으면 컴포넌트는 provider를 따르고, 이 넷은 서버에서든 어느 브라우저에서든 미국 영어(`en-US`)로 씁니다.

알아 둘 것은 `formatString`입니다. A2UI에는 연산자가 없어서, 값을 문장에 넣는 유일한 방법입니다.

## 버전

카탈로그는 **A2UI v1.0** 기준으로 썼고, 파일이 스스로 `protocolVersion`에 그렇게 적어 둡니다. v0.9 카탈로그에는 `theme` 키가 있었고 모든 컴포넌트를 `ComponentCommon`으로 감쌌습니다. v1.0에는 둘 다 없고 대신 `instructions`와 `anyComponent`·`anyFunction`을 담은 `$defs`가 생겼습니다.

**어댑터는 기본으로 v1.0을 그립니다.** v1.0 메시지는 `"version": "1.0"`을 적고, prop을 `{ "@path": … }`로 바인딩하며, 함수를 `{ "@call": … }`로 호출합니다.

```json
{
  "version": "1.0",
  "updateComponents": {
    "surfaceId": "profile",
    "components": [
      {
        "id": "root",
        "component": "TextField",
        "label": "Email",
        "value": { "@path": "/email" },
        "checks": [
          {
            "condition": { "@call": "email", "args": { "value": { "@path": "/email" } } },
            "message": "Enter an email address"
          }
        ]
      }
    ]
  }
}
```

v1.0에서 어댑터는 `@a2ui/web_core`의 v1.0 스키마와 함수를 그대로 씁니다. check는 카탈로그가 선언한 대로 검사 결과 객체를 돌려줍니다. `message` 없이 쓴 check는 함수가 돌려준 영어 메시지를 보여 주고, `and`, `or`, `not`이면 "Validation failed"를 보여 줍니다. v1.0 컴포넌트에는 `accessibility.live`, `accessibility.hidden`, `metadata` 객체가 더 붙을 수 있습니다. 이를 읽는 컴포넌트는 없고, 컴포넌트는 그대로 그려집니다. `metadata.extensions`의 키가 `:`처럼 유니코드 식별자에 쓸 수 없는 문자를 담고 있으면 `@a2ui/web_core`가 거부합니다.

**`protocolVersion: 'v0.9'`는 v0.9 메시지를 그립니다.** v0.9 메시지는 `"version": "v0.9"`를 적고 `path`와 `call`로 바인딩하고 호출하며, 어댑터는 v0.9의 스키마와 함수로 이를 그립니다. 카탈로그는 v1.0 표기로 쓰여 있으므로, v0.9로 쓰는 에이전트는 이 파일이 아닌 다른 곳에서 형식을 알고 있어야 합니다. 카탈로그가 허용하지만 v0.9가 거부하는 세 가지는 받아 줍니다. 컴포넌트의 `accessibility`는 v1.0이 봉투로 옮긴 것입니다. `message` 없는 check는 필드에 "Validation failed"를 보여 줍니다. `Action`의 `userMessage`는 host가 받는 action에 event의 `name`, `context`와 함께 값을 풀어 둔 채로 들어 있습니다.

**어댑터는 `@a2ui/react/v0_9`를 import합니다.** `@a2ui/react`에는 v0.9 다음 버전용 진입점이 따로 없습니다. 루트가 두 버전을 모두 그리는 렌더러 하나이고, `v0_9`는 그것을 다시 export합니다. 스펙은 1.0인데 `@a2ui/*` 패키지는 0.15.x이고, 0.13, 0.14, 0.15가 모두 v1.0을 읽는 방식을 바꿨습니다. 형식이 자리 잡기 전까지 주변 도구는 계속 움직일 것으로 보면 됩니다.

## 다음

- 프로토콜 자체는 [a2ui.org](https://a2ui.org)에, 본보기로 삼은 [Basic Catalog](https://github.com/google/A2UI/blob/main/specification/v1_0/catalogs/basic/catalog.json)는 저장소에 있습니다.
- 컴포넌트 자체의 prop이 무슨 뜻인지는 [컴포넌트](../components/)에 있습니다.

:::

::: fw flutter

A2UI 카탈로그와 그 렌더러는 React 패키지에만 있습니다. Flutter 패키지에는 이 카탈로그를 그리는 렌더러가 없습니다.

:::
