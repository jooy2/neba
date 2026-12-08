import 'dart:math' as math;

import 'package:flutter/widgets.dart';
import 'package:neba/neba.dart';

const int _days = 365;

// A year of daily readings: more points than a plot this wide has pixels.
final List<Object> _dates = <Object>[
  for (int index = 0; index < _days; index++) DateTime.utc(2025).add(Duration(days: index)),
];
final List<num> _readings = <num>[
  for (int index = 0; index < _days; index++)
    (1200 +
            index * 1.8 +
            math.sin(index / 9) * 140 +
            math.sin(index / 2.3) * 60 +
            math.cos(index / 31) * 220)
        .round(),
];

class LineChartBrush extends StatelessWidget {
  const LineChartBrush({super.key});

  @override
  Widget build(BuildContext context) {
    return NebaCard(
      title: const Text('Daily signups'),
      subtitle: const Text('Drag the strip to choose a window'),
      child: NebaLineChart(
        label: 'Signups by day',
        height: 280,
        categories: _dates,
        series: <NebaChartSeries>[NebaChartSeries(name: 'Signups', data: _readings)],
        brush: const NebaChartBrush(defaultRange: (240, 320)),
      ),
    );
  }
}
