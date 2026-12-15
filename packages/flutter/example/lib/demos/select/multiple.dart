import 'package:flutter/widgets.dart';
import 'package:neba/neba.dart';

const List<NebaSelectOption<String>> _channels = <NebaSelectOption<String>>[
  NebaSelectOption<String>(value: 'email', label: Text('Email')),
  NebaSelectOption<String>(value: 'sms', label: Text('SMS')),
  NebaSelectOption<String>(value: 'push', label: Text('Push notification')),
  NebaSelectOption<String>(value: 'slack', label: Text('Slack')),
  NebaSelectOption<String>(value: 'webhook', label: Text('Webhook'), disabled: true),
];

class SelectMultiple extends StatelessWidget {
  const SelectMultiple({super.key});

  @override
  Widget build(BuildContext context) {
    return const NebaSelect<String>.multiple(
      items: _channels,
      label: Text('Notify by'),
      placeholder: Text('Choose channels'),
      defaultValue: <String>['email', 'slack'],
    );
  }
}
