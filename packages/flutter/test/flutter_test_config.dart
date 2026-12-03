// Run before every test file in this folder.

import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:leak_tracker_flutter_testing/leak_tracker_flutter_testing.dart';
import 'package:neba/src/internal/focus_ring.dart';
import 'package:neba/src/internal/surface.dart';

Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  // The binding a widget test would create on its own, made up front so that
  // a plain test has a keyboard to reset too.
  TestWidgetsFlutterBinding.ensureInitialized();

  // The grain tile is decoded once and kept for the whole app, so it is made
  // here, before leak tracking starts, rather than counted against the first
  // test that draws a sheet.
  await _decodeGrain();

  // Every controller, notifier, painter and picture a test makes has to be
  // disposed by the end of it: a widget that forgets one fails the test file.
  LeakTesting.enable();

  // The image cache gives a picture's handle back a frame after it lets the
  // picture go, and no frame follows a test's last one. The library never
  // makes a handle of its own; Flutter's `Image` and the cache do.
  LeakTesting.settings = LeakTesting.settings.withIgnored(
    classes: <String>['ImageStreamCompleterHandle'],
  );

  // Every test starts as if nothing had been pressed yet, and with the key
  // listener the test binding took away after the last test attached again.
  setUp(NebaInputModality.reset);

  // The image cache outlives a test, so the pictures one test loaded are let
  // go when it ends, rather than found by the next one or counted as leaks.
  tearDown(() {
    PaintingBinding.instance.imageCache
      ..clear()
      ..clearLiveImages();
  });

  await testMain();
}

Future<void> _decodeGrain() {
  final Completer<void> decoded = Completer<void>();
  final ValueListenable<ui.Image?> tile = NebaGrain.tile;

  void handleTile() {
    if (tile.value != null && !decoded.isCompleted) {
      decoded.complete();
    }
  }

  tile.addListener(handleTile);
  handleTile();

  return decoded.future.whenComplete(() => tile.removeListener(handleTile));
}
