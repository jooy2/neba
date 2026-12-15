import 'package:flutter/widgets.dart';
import 'package:neba/neba.dart';

const List<NebaSelectOption<String>> _plans = <NebaSelectOption<String>>[
  NebaSelectOption<String>(value: 'starter', label: Text('Starter')),
  NebaSelectOption<String>(value: 'team', label: Text('Team')),
  NebaSelectOption<String>(value: 'business', label: Text('Business')),
];

const List<NebaSelectOption<String>> _tags = <NebaSelectOption<String>>[
  NebaSelectOption<String>(value: 'bug', label: Text('Bug')),
  NebaSelectOption<String>(value: 'feature', label: Text('Feature')),
  NebaSelectOption<String>(value: 'docs', label: Text('Docs')),
];

class SelectIndicator extends StatelessWidget {
  const SelectIndicator({super.key});

  @override
  Widget build(BuildContext context) {
    return const NebaFlex(
      wrap: true,
      spacing: 4,
      alignItems: NebaAlignItems.start,
      children: <Widget>[
        NebaSelect<String>(items: _plans, label: Text('Check'), defaultValue: 'team'),
        NebaSelect<String>(
          indicator: NebaSelectIndicator.radio,
          items: _plans,
          label: Text('Radio'),
          defaultValue: 'team',
        ),
        NebaSelect<String>.multiple(
          items: _tags,
          label: Text('Checkbox'),
          defaultValue: <String>['bug'],
        ),
        NebaSelect<String>.multiple(
          indicator: NebaSelectIndicator.check,
          items: _tags,
          label: Text('Check, multiple'),
          defaultValue: <String>['bug'],
        ),
      ],
    );
  }
}
