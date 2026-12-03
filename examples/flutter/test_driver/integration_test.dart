// The host's side of `flutter drive`: it writes each screenshot the flows take
// on the device to `NEBA_SCREENSHOTS`, or to `build/screenshots`, as a PNG
// named after it.

import 'dart:io';

import 'package:integration_test/integration_test_driver_extended.dart';

Future<void> main() {
  final String folder = Platform.environment['NEBA_SCREENSHOTS'] ?? 'build/screenshots';

  return integrationDriver(
    onScreenshot: (String name, List<int> bytes, [Map<String, Object?>? args]) async {
      final File file = File('$folder/$name.png');

      await file.create(recursive: true);
      await file.writeAsBytes(bytes);

      return true;
    },
  );
}
