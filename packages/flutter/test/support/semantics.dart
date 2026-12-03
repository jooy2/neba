// Semantics matchers the package's floor, Flutter 3.41, does not have.

import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

/// Matches a semantics node that plays [role].
///
/// `matchesSemantics` takes a `role` only in releases after 3.41, so a test
/// that has to pass on the floor checks the role beside it, as
/// `allOf(hasRole(...), matchesSemantics(...))`.
Matcher hasRole(SemanticsRole role) {
  return isA<SemanticsNode>().having(
    (SemanticsNode node) => node.getSemanticsData().role,
    'role',
    role,
  );
}
