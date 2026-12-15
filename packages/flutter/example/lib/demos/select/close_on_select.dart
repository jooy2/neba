import 'package:flutter/widgets.dart';
import 'package:neba/neba.dart';

const List<NebaSelectOption<String>> _sorts = <NebaSelectOption<String>>[
  NebaSelectOption<String>(value: 'newest', label: Text('Newest first')),
  NebaSelectOption<String>(value: 'oldest', label: Text('Oldest first')),
  NebaSelectOption<String>(value: 'popular', label: Text('Most popular')),
  NebaSelectOption<String>(value: 'price', label: Text('Lowest price')),
];

const List<NebaSelectOption<String>> _people = <NebaSelectOption<String>>[
  NebaSelectOption<String>(value: 'ada', label: Text('Ada Lovelace')),
  NebaSelectOption<String>(value: 'grace', label: Text('Grace Hopper')),
  NebaSelectOption<String>(value: 'alan', label: Text('Alan Turing')),
];

class SelectCloseOnSelect extends StatelessWidget {
  const SelectCloseOnSelect({super.key});

  @override
  Widget build(BuildContext context) {
    return const NebaFlex(
      wrap: true,
      spacing: 4,
      alignItems: NebaAlignItems.start,
      children: <Widget>[
        NebaSelect<String>(
          indicator: NebaSelectIndicator.radio,
          closeOnSelect: false,
          items: _sorts,
          label: Text('Sort by'),
          defaultValue: 'newest',
        ),
        NebaSelect<String>.multiple(
          closeOnSelect: true,
          items: _people,
          label: Text('Assignee'),
          placeholder: Text('Pick people'),
        ),
      ],
    );
  }
}
