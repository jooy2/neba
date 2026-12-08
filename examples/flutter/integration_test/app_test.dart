// The flows on a simulator, an emulator or a real device.
//
//   flutter test integration_test -d <device>
//   tool/flows.sh <device>
//
// The second runs them through `flutter drive`, whose driver saves every
// screenshot a flow takes on the host. `examples/README.md` says how to start
// a device without its window.

import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

import 'flows.dart';

void main() {
  final IntegrationTestWidgetsFlutterBinding binding =
      IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  // Android draws Flutter on a surface a screenshot cannot read, so each test
  // turns it into an image once, before its first screenshot; the binding
  // turns it back when the test ends. Elsewhere the call does nothing.
  bool converted = false;

  setUp(() {
    converted = false;
  });

  flows(
    capture: (WidgetTester tester, String name) async {
      if (!converted) {
        await binding.convertFlutterSurfaceToImage();
        converted = true;
      }

      await tester.pump();
      await binding.takeScreenshot(name);
    },
  );
}
