# Examples

Apps that use Neba UI the way a consumer does, rather than through the documentation site. None of them is published.

## Flutter (`examples/flutter`)

A sample app for iOS, iPadOS and Android. It depends on `packages/flutter` and on the gallery in `packages/flutter/example` by path, so it shows the same demo files the documentation site shows, the three screens of a real app among them: a landing page, a dashboard and a sign-up flow.

```bash
cd examples/flutter
flutter pub get
flutter run
```

### Tests

The flows in `integration_test/flows.dart` are written once and run in two places.

- **On the host**, with no device: `flutter test`. `test/app_test.dart` runs every flow at a phone's size and at a tablet's, and `test/demos_test.dart` lays out every demo the way the app shows it, in the app's own Inter rather than the test font, at 360×640, 390×844 and 834×1194 and checks that no demo names a picture only the documentation site serves. This is what CI runs.
- **On a simulator, an emulator or a real device**: `tool/flows.sh <device>`, which runs them through `flutter drive` and saves the screenshots they take on the host, in `build/screenshots/<device>/light` and `/dark`; or `flutter test integration_test -d <device>`, which runs the same flows and keeps no screenshots. `flutter devices` lists the ids, and `FLUTTER="fvm flutter" tool/flows.sh <device>` runs them on another SDK.

The flows walk the three screens of a real app in both themes: the landing page's tabs, billing period, questions and sign-up form; the dashboard's search, channel list, selection, the dialog that asks before cancelling and the toast after fulfilling; and the sign-up flow's three steps. A screenshot is taken at each step, on Android after the binding turns Flutter's surface into an image it can read.

A device can run without its window, so a test run does not take over the screen:

```bash
xcrun simctl boot "iPhone 17"
```

```bash
emulator -avd <name> -no-window -no-audio
```

`xcrun simctl boot` starts the simulator without opening the Simulator app, and `flutter devices` finds it either way. Shut it down afterwards with `xcrun simctl shutdown "iPhone 17"`, or `adb emu kill` for the emulator.

The project names no development team, and a real iPhone or iPad needs one to sign the app. Pass yours with `FLUTTER_XCODE_DEVELOPMENT_TEAM=<team id> flutter run -d <device>`, which writes nothing into the project; a team chosen in Xcode is written into `ios/Runner.xcodeproj/project.pbxproj`, so leave that line out of a commit. A real Android device needs USB debugging turned on.
