import {
  colorRow,
  densityRow,
  elevationRow,
  focusRows,
  from,
  semanticLabelRow,
  sizeRow,
  variantRow,
  WIDGET,
  type PropRow
} from './shared';

export default {
  Select: [
    variantRow('Select', 'NebaVariant.outline'),
    sizeRow('Select'),
    colorRow('Select'),
    densityRow('Select'),
    elevationRow('Select'),
    from('Select', 'items', {
      type: 'List<NebaSelectOption<T>>',
      description: {
        ko: '옵션 목록. NebaSelectOption(value, label, disabled, group)의 리스트이며, label은 보통 Text입니다. group이 같은 연속된 옵션 위에 제목이 붙습니다',
        en: 'The options, as a list of NebaSelectOption(value, label, disabled, group), each label usually a Text. Adjacent options naming the same group get a heading over them'
      }
    }),
    from('Select', 'multiple', {
      name: 'NebaSelect.multiple',
      type: 'constructor',
      default: undefined,
      description: {
        ko: '값을 여러 개 드는 select를 만드는 생성자. 고르는 동안 목록이 열려 있고, value · defaultValue · onValueChange가 리스트로 말합니다',
        en: 'The constructor of a select that holds more than one value. The list stays open while they are chosen, and value, defaultValue and onValueChange speak in lists'
      }
    }),
    from('Select', 'value', {
      type: 'T? · List<T>?',
      description: {
        ko: '선택된 옵션의 값. NebaSelect.multiple이면 리스트입니다. controlled select에 쓰며, null이면 select가 defaultValue에서 시작해 상태를 스스로 관리합니다',
        en: "The chosen option's value, a list with NebaSelect.multiple, for a controlled select. Left null, the select keeps its own state, starting from defaultValue"
      }
    }),
    from('Select', 'defaultValue', { type: 'T? · List<T>?' }),
    from('Select', 'onValueChange', {
      type: 'ValueChanged<T>? · ValueChanged<List<T>>?',
      description: {
        ko: '옵션을 고를 때 그 값으로 호출됩니다. NebaSelect.multiple이면 고른 순서대로 담긴 리스트를 받습니다',
        en: 'Called with the value of the option that was chosen. A NebaSelect.multiple gets the list, in the order the values were chosen'
      }
    }),
    from('Select', 'indicator', {
      type: 'NebaSelectIndicator?',
      default: 'multiple ? NebaSelectIndicator.checkbox : NebaSelectIndicator.check'
    }),
    from('Select', 'closeOnSelect', { type: 'bool?' }),
    from('Select', 'placeholder', {
      type: `${WIDGET}?`,
      description: {
        ko: '아무것도 고르지 않았을 때 트리거에 흐리게 보이는 내용. 보통 Text입니다',
        en: 'Shown muted in the trigger while nothing is chosen, usually a Text'
      }
    }),
    from('Select', 'label', {
      type: `${WIDGET}?`,
      description: {
        ko: 'select의 이름. 보통 Text이며, 화면 낭독기는 이것을 트리거의 이름으로 읽습니다',
        en: "The select's name, usually a Text. A screen reader hears it as the trigger's name"
      }
    }),
    from('Select', 'labelPlacement', {
      type: 'NebaLabelPlacement?',
      default: 'NebaLabelPlacement.top'
    }),
    from('Select', 'description', { type: `${WIDGET}?` }),
    from('Select', 'error', { type: `${WIDGET}?` }),
    from('Select', 'invalid', { type: 'bool?', default: 'error != null' }),
    from('Select', 'startIcon', {
      type: `${WIDGET}?`,
      description: {
        ko: '값 앞에 놓이는 아이콘. select가 내려주는 IconTheme으로 글 크기의 1.2배가 되고 흐리게 그려집니다',
        en: 'Before the value, drawn muted at 1.2 times its size through the IconTheme the select hands down'
      }
    }),
    from('Select', 'fullWidth', {
      type: 'bool',
      description: {
        ko: '주어진 너비만큼 늘어납니다. 주지 않으면 가장 긴 옵션, placeholder, 쉬고 있는 float 라벨 중 가장 넓은 것만큼의 너비입니다',
        en: 'Stretches to the width it is given. Otherwise as wide as its widest option, its placeholder or a resting float label'
      }
    }),
    from('Select', 'open', { type: 'bool?' }),
    from('Select', 'defaultOpen', { type: 'bool' }),
    from('Select', 'onOpenChange', { type: 'ValueChanged<bool>?' }),
    from('Select', 'readOnly', {
      type: 'bool',
      description: {
        ko: '값은 보이지만 바뀌지 않습니다. 옵션을 읽을 수 있도록 목록은 열리지만 아무것도 고를 수 없고, trigger는 focus를 받으며 평평해지고 채도가 빠집니다',
        en: 'Shown but not changeable. The list still opens so the options can be read, and nothing in it can be chosen; the trigger keeps the focus, goes flat and drains the saturation'
      }
    }),
    from('Select', 'disabled', { type: 'bool' }),
    semanticLabelRow,
    ...focusRows
  ]
} satisfies Record<string, PropRow[]>;
