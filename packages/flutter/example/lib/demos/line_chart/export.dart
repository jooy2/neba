import 'package:flutter/widgets.dart';
import 'package:neba/neba.dart';

const List<Object> _months = <Object>['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

class LineChartExport extends StatefulWidget {
  const LineChartExport({super.key});

  @override
  State<LineChartExport> createState() => _LineChartExportState();
}

class _LineChartExportState extends State<LineChartExport> {
  String? _csv;

  @override
  Widget build(BuildContext context) {
    final String? csv = _csv;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: <Widget>[
        NebaCard(
          title: const Text('Weekly active users'),
          subtitle: const Text('Press the corner to take the numbers'),
          child: NebaLineChart(
            label: 'Weekly active users by month',
            categories: _months,
            exportable: true,
            // The CSV, byte-order mark first, for the app to save or send.
            onExport: (String text) => setState(() => _csv = text.replaceFirst('﻿', '')),
            series: const <NebaChartSeries>[
              NebaChartSeries(name: 'Web', data: <num>[1820, 1960, 2140, 2080, 2310, 2460]),
              NebaChartSeries(name: 'Mobile', data: <num>[940, 1120, 1310, 1480, 1610, 1790]),
            ],
          ),
        ),
        if (csv != null)
          NebaCodeBlock(code: csv, title: const Text('weekly-active-users.csv'), size: NebaSize.sm),
      ],
    );
  }
}
