/// `NebaSelect`, one value chosen from a list of them.
library;

import 'dart:ui' show SemanticsValidationResult;

import 'package:flutter/gestures.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import 'package:neba/src/internal/button_group.dart';
import 'package:neba/src/internal/choice.dart';
import 'package:neba/src/internal/disclosure.dart';
import 'package:neba/src/internal/field.dart';
import 'package:neba/src/internal/fieldset.dart';
import 'package:neba/src/internal/floating.dart';
import 'package:neba/src/internal/glyphs.dart';
import 'package:neba/src/internal/ink.dart';
import 'package:neba/src/internal/listbox.dart';
import 'package:neba/src/internal/motion.dart';
import 'package:neba/src/internal/notch.dart';
import 'package:neba/src/internal/sizer.dart';
import 'package:neba/src/internal/surface.dart';
import 'package:neba/src/theme/scale.dart';
import 'package:neba/src/theme/theme.dart';
import 'package:neba/src/theme/tokens.dart';
import 'package:neba/src/types.dart';

/// One option of a [NebaSelect].
@immutable
class NebaSelectOption<T> {
  /// An option standing for [value].
  const NebaSelectOption({required this.value, this.label, this.disabled = false, this.group});

  /// What choosing the option makes the select's value.
  final T value;

  /// What the list and the trigger show, usually a [Text]. Defaults to the
  /// value's own text. A `Text` is also what typeahead matches and what a
  /// screen reader reads; any other widget is matched and read by its value.
  final Widget? label;

  /// Listed, but not available to choose.
  final bool disabled;

  /// A heading over this option and the ones next to it that name the same
  /// group. A group is a run of adjacent options, so the list's order is the
  /// order given, and two runs naming one group draw two headings. The
  /// heading cannot be highlighted, chosen or reached by typeahead.
  final String? group;
}

/// What marks a row of a [NebaSelect] as chosen.
enum NebaSelectIndicator {
  /// A tick on the chosen rows, and nothing on the others.
  check,

  /// A checkbox on every row, empty until the row is chosen. For
  /// [NebaSelect.multiple].
  checkbox,

  /// A radio on every row, empty until the row is chosen. For a select
  /// holding one value.
  radio,
}

/// One value chosen from a list of them, generic over the type of the value.
///
/// The trigger is a `NebaTextField`'s shell wearing a chevron, so a select
/// and the fields around it share their height, corners and edge. A press on
/// it, the arrow keys, Enter or Space open the list under it; the arrow keys,
/// Home and End move the highlight there, typing the first letters of an
/// option reaches it, and Enter, Space or a press chooses. Typing at a closed
/// trigger chooses the option it reaches, as a native select does. Escape,
/// Tab, a press outside and, unless [closeOnSelect] is off, the choice itself
/// close the list and give the focus back to the trigger.
///
/// It is as wide as its widest option, so choosing a shorter one never moves
/// it under the pointer, unless it is [fullWidth]. Controlled with [value]
/// and [onValueChange], or left to keep its own state from [defaultValue].
///
/// [NebaSelect.multiple] holds a list of values instead: a choice adds its
/// option to the list or takes it back out, the list stays open while the
/// set is built, and the trigger writes the chosen labels in the order they
/// were chosen.
///
/// ```dart
/// NebaSelect<String>(
///   label: const Text('Region'),
///   placeholder: const Text('Pick a region'),
///   items: const <NebaSelectOption<String>>[
///     NebaSelectOption<String>(value: 'icn', label: Text('Seoul')),
///     NebaSelectOption<String>(value: 'nrt', label: Text('Tokyo')),
///   ],
/// )
/// ```
class NebaSelect<T> extends StatefulWidget {
  /// A select over [items], holding one value.
  const NebaSelect({
    required this.items,
    this.value,
    this.defaultValue,
    this.onValueChange,
    this.indicator,
    this.closeOnSelect,
    this.placeholder,
    this.label,
    this.labelPlacement,
    this.description,
    this.error,
    this.invalid,
    this.startIcon,
    this.variant,
    this.size,
    this.color,
    this.density,
    this.elevation,
    this.fullWidth = false,
    this.disabled = false,
    this.readOnly = false,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.semanticLabel,
    this.focusNode,
    this.autofocus = false,
    super.key,
  }) : multiple = false,
       values = null,
       defaultValues = null,
       onValuesChange = null,
       assert(
         indicator != NebaSelectIndicator.checkbox,
         'A select holding one value takes `radio`, not `checkbox`.',
       ),
       assert(
         elevation == null || (elevation >= nebaElevationMin && elevation <= nebaElevationMax),
       );

  /// A select over [items], holding a list of values.
  ///
  /// [value], [defaultValue] and [onValueChange] speak in lists here, which
  /// is why this is a constructor of its own rather than a flag.
  const NebaSelect.multiple({
    required this.items,
    List<T>? value,
    List<T>? defaultValue,
    ValueChanged<List<T>>? onValueChange,
    this.indicator,
    this.closeOnSelect,
    this.placeholder,
    this.label,
    this.labelPlacement,
    this.description,
    this.error,
    this.invalid,
    this.startIcon,
    this.variant,
    this.size,
    this.color,
    this.density,
    this.elevation,
    this.fullWidth = false,
    this.disabled = false,
    this.readOnly = false,
    this.open,
    this.defaultOpen = false,
    this.onOpenChange,
    this.semanticLabel,
    this.focusNode,
    this.autofocus = false,
    super.key,
  }) : multiple = true,
       values = value,
       defaultValues = defaultValue,
       onValuesChange = onValueChange,
       value = null,
       defaultValue = null,
       onValueChange = null,
       assert(
         indicator != NebaSelectIndicator.radio,
         'A select holding a list of values takes `checkbox`, not `radio`.',
       ),
       assert(
         elevation == null || (elevation >= nebaElevationMin && elevation <= nebaElevationMax),
       );

  /// The options, in the order the list shows them.
  final List<NebaSelectOption<T>> items;

  /// Whether the select holds a list of values, as [NebaSelect.multiple]
  /// makes it.
  final bool multiple;

  /// The chosen option's value, for a controlled select. Leave it `null` and
  /// the select keeps its own state, starting from [defaultValue].
  final T? value;

  /// Which option starts chosen, for an uncontrolled select.
  final T? defaultValue;

  /// Called with the value of the option that was chosen.
  final ValueChanged<T>? onValueChange;

  /// The chosen values of a multiple select, for a controlled one, which
  /// [NebaSelect.multiple] takes as `value`. Leave it `null` and the select
  /// keeps its own list, starting from [defaultValues].
  final List<T>? values;

  /// The values a multiple select that keeps its own state starts with,
  /// which [NebaSelect.multiple] takes as `defaultValue`.
  final List<T>? defaultValues;

  /// Called with the values a multiple select now holds, in the order they
  /// were chosen, which [NebaSelect.multiple] takes as `onValueChange`.
  final ValueChanged<List<T>>? onValuesChange;

  /// What marks a row as chosen: a tick on the chosen rows, or a control on
  /// every row. The control follows [multiple], so a multiple select takes
  /// [NebaSelectIndicator.checkbox] and a single one
  /// [NebaSelectIndicator.radio]. Defaults to
  /// [NebaSelectIndicator.checkbox] for a multiple select and
  /// [NebaSelectIndicator.check] for a single one.
  final NebaSelectIndicator? indicator;

  /// Whether choosing a row closes the list. Left open, the list stays up
  /// until Escape, Tab or a press outside it. Defaults to whether the select
  /// holds one value.
  final bool? closeOnSelect;

  /// What the trigger shows while nothing is chosen, usually a [Text], muted
  /// as a field's placeholder is.
  final Widget? placeholder;

  /// The select's name, usually a [Text]. A screen reader hears it as the
  /// trigger's name.
  final Widget? label;

  /// Where [label] is drawn: above the trigger, in a notch cut into its top
  /// edge, or inside it while nothing is chosen, the trigger does not hold
  /// the focus and the list is closed. A [startIcon] keeps a `float` label in
  /// the notch. Defaults to `NebaProvider`'s, then [NebaLabelPlacement.top].
  final NebaLabelPlacement? labelPlacement;

  /// Helper text under the trigger, usually a [Text].
  final Widget? description;

  /// An error under the trigger, usually a [Text]. Giving one turns the
  /// select invalid.
  final Widget? error;

  /// Whether the select is invalid, for when something else owns the
  /// validity. Defaults to whether there is an [error].
  final bool? invalid;

  /// Before the value, drawn at 1.2 times its size and muted.
  final Widget? startIcon;

  /// The weight of the trigger's sheet. Defaults to `NebaProvider`'s, then
  /// [NebaVariant.outline].
  final NebaVariant? variant;

  /// The height floor and the type scale, a field's. Defaults to
  /// `NebaProvider`'s, then [NebaSize.md].
  final NebaSize? size;

  /// The colour family of the edge, the ring and the list's highlight.
  /// Defaults to [NebaColor.primary]; an invalid select is
  /// [NebaColor.danger].
  final NebaColor? color;

  /// The inline padding, and nothing else. Defaults to `NebaProvider`'s, then
  /// [NebaDensity.standard].
  final NebaDensity? density;

  /// The trigger's drop shadow, from `0`, which is none, to `3`. The list has
  /// its own, fixed at `3`: it floats above the page.
  final NebaElevation? elevation;

  /// Stretches to the width it is given. Otherwise the select is as wide as
  /// its widest option, its placeholder or a floating label at rest.
  final bool fullWidth;

  /// Grey, out of the focus order, and closed.
  final bool disabled;

  /// Shows its value but does not change it. The list still opens, so the
  /// options can be read, and nothing in it can be chosen; the trigger keeps
  /// the focus and goes flat.
  final bool readOnly;

  /// Whether the list is open. With [onOpenChange] the caller owns the
  /// state; without it the select keeps its own.
  final bool? open;

  /// Whether a select that keeps its own state starts open.
  final bool defaultOpen;

  /// Called whenever the list opens or closes.
  final ValueChanged<bool>? onOpenChange;

  /// What a screen reader names the trigger, in place of [label]: for a
  /// select with no label of its own, one in a table cell, say.
  final String? semanticLabel;

  /// The trigger's focus node, when the caller drives the focus.
  final FocusNode? focusNode;

  /// Whether the trigger takes the focus when it is first built.
  final bool autofocus;

  @override
  State<NebaSelect<T>> createState() => _NebaSelectState<T>();
}

class _NebaSelectState<T> extends State<NebaSelect<T>> {
  /// Its own `disabled`, or that of a disabled `NebaFieldset` around it.
  bool get _disabled => nebaFieldsetDisabled(context, widget.disabled);

  final NebaTypeahead _typeahead = NebaTypeahead();
  final FocusNode _listNode = FocusNode(debugLabel: 'NebaSelect list');
  FocusNode? _ownNode;
  late T? _value = widget.defaultValue;
  late List<T> _values = <T>[...?widget.defaultValues];
  late bool _open = widget.defaultOpen;
  // The option the pointer or the keys are on, by its index in `items`.
  int? _highlight;
  // Whether the keys put it there, so the list scrolls to show it.
  bool _reveal = false;
  // Whether the select asked to open and set the highlight it opens on, so a
  // caller's `open` arriving after does not set it again.
  bool _prepared = false;

  FocusNode get _triggerNode {
    return widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'NebaSelect'));
  }

  T? get _current => widget.value ?? _value;

  /// What a multiple select holds, in the order it was chosen.
  List<T> get _currentValues => widget.values ?? _values;

  bool _isChosen(T value) {
    return widget.multiple ? _currentValues.contains(value) : value == _current;
  }

  bool get _closesOnSelect => widget.closeOnSelect ?? !widget.multiple;

  /// What the rows are marked with. The argument says whether a control is
  /// drawn, and [NebaSelect.multiple] says which one: a checkbox on a single
  /// select, or a radio on a multiple one, would tell the reader the opposite
  /// of what the list does.
  NebaSelectIndicator get _indicator {
    final NebaSelectIndicator asked =
        widget.indicator ??
        (widget.multiple ? NebaSelectIndicator.checkbox : NebaSelectIndicator.check);

    if (asked == NebaSelectIndicator.check) {
      return NebaSelectIndicator.check;
    }

    return widget.multiple ? NebaSelectIndicator.checkbox : NebaSelectIndicator.radio;
  }

  bool get _isOpen => widget.open ?? _open;

  // A read-only select still opens, so its options can be read; it is the
  // value that is locked, as Base UI's is.
  bool get _readOnly => widget.readOnly && !_disabled;

  @override
  void initState() {
    super.initState();

    if (_isOpen) {
      _highlight = _selectedIndex;
      _reveal = true;
    }
  }

  @override
  void didUpdateWidget(NebaSelect<T> oldWidget) {
    super.didUpdateWidget(oldWidget);

    final bool wasOpen = oldWidget.open ?? _open;

    // Opened from outside: the list starts on the chosen option, as it does
    // when the select opens itself.
    if (_isOpen && !wasOpen && !_prepared) {
      _highlight = _selectedIndex;
      _reveal = true;
      _typeahead.reset();
    }

    if (_isOpen != wasOpen || !_isOpen) {
      _prepared = false;
    }

    if (_highlight != null && _highlight! >= widget.items.length) {
      _highlight = null;
    }

    // A controlled select handed back empty is cleared rather than left with
    // what the reader last chose, which was kept while the value was `null`.
    if (oldWidget.value != null && widget.value == null) {
      _value = null;
    }

    if (oldWidget.values != null && widget.values == null) {
      _values = <T>[];
    }
  }

  @override
  void dispose() {
    _typeahead.dispose();
    _listNode.dispose();
    _ownNode?.dispose();
    super.dispose();
  }

  /// The chosen option, or for a multiple select the first chosen one in the
  /// list, which is where the list opens.
  int? get _selectedIndex {
    if (widget.multiple) {
      final List<T> values = _currentValues;

      if (values.isEmpty) {
        return null;
      }

      final int index = widget.items.indexWhere(
        (NebaSelectOption<T> option) => values.contains(option.value),
      );

      return index < 0 ? null : index;
    }

    final T? current = _current;

    if (current == null) {
      return null;
    }

    final int index = widget.items.indexWhere(
      (NebaSelectOption<T> option) => option.value == current,
    );

    return index < 0 ? null : index;
  }

  /// The options a multiple select holds, in the order they were chosen. A
  /// value no option has is left out.
  List<NebaSelectOption<T>> get _chosenOptions {
    final List<NebaSelectOption<T>> chosen = <NebaSelectOption<T>>[];

    for (final T value in _currentValues) {
      for (final NebaSelectOption<T> option in widget.items) {
        if (option.value == value) {
          chosen.add(option);
          break;
        }
      }
    }

    return chosen;
  }

  bool _enabledAt(int index) => !widget.items[index].disabled;

  int? _firstEnabled({bool last = false}) {
    final int count = widget.items.length;

    for (int i = 0; i < count; i++) {
      final int index = last ? count - 1 - i : i;

      if (_enabledAt(index)) {
        return index;
      }
    }

    return null;
  }

  /// The words of each option, or `null` for one that cannot be reached.
  List<String?> get _typeaheadLabels {
    return <String?>[
      for (final NebaSelectOption<T> option in widget.items)
        option.disabled ? null : _wordsOf(option),
    ];
  }

  void _setOpen(bool open, {int? highlight}) {
    if (open == _isOpen || (open && _disabled)) {
      return;
    }

    setState(() {
      if (widget.open == null) {
        _open = open;
      }

      if (open) {
        _highlight = highlight;
        _reveal = true;
        _typeahead.reset();
      }

      _prepared = open && widget.open != null;
    });

    widget.onOpenChange?.call(open);
  }

  void _choose(int index) {
    final NebaSelectOption<T> option = widget.items[index];

    if (option.disabled || _disabled || _readOnly) {
      return;
    }

    if (widget.multiple) {
      final List<T> current = _currentValues;
      // A second choice of an option takes it back out.
      final List<T> next = current.contains(option.value)
          ? <T>[
              for (final T value in current)
                if (value != option.value) value,
            ]
          : <T>[...current, option.value];

      if (widget.values == null) {
        setState(() => _values = next);
      }

      widget.onValuesChange?.call(next);

      return;
    }

    final bool changed = option.value != _current;

    if (widget.value == null) {
      setState(() => _value = option.value);
    }

    if (changed) {
      widget.onValueChange?.call(option.value);
    }
  }

  /// A row chosen in the open list, by a press, Enter or Space.
  void _chooseInList(int index) {
    _choose(index);

    if (_closesOnSelect) {
      _setOpen(false);
    }
  }

  void _togglePointer() {
    if (_isOpen) {
      _setOpen(false);
    } else {
      // A press opens on the chosen option and leaves the rest unlit until
      // the pointer moves over them.
      _setOpen(true, highlight: _selectedIndex);
    }
  }

  void _highlightFromPointer(int index) {
    if (_highlight != index || _reveal) {
      setState(() {
        _highlight = index;
        _reveal = false;
      });
    }
  }

  void _leaveFromPointer(int index) {
    if (_highlight == index && !_reveal) {
      setState(() => _highlight = null);
    }
  }

  void _moveHighlight(int? index) {
    if (index != null && (index != _highlight || !_reveal)) {
      setState(() {
        _highlight = index;
        _reveal = true;
      });
    }
  }

  /// Closes the list and moves the focus on from the trigger, as Tab out of
  /// an open native select does.
  void _tabOut({required bool backwards}) {
    _setOpen(false);
    SchedulerBinding.instance.addPostFrameCallback((Duration _) {
      if (!mounted) {
        return;
      }

      // The list gave the focus back as it closed, and that lands first, so
      // the focus moves on from the trigger.
      FocusManager.instance.applyFocusChangesIfNeeded();

      final FocusNode node = _triggerNode;

      if (node.hasFocus) {
        backwards ? node.previousFocus() : node.nextFocus();
      }
    });
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent || _disabled) {
      return KeyEventResult.ignored;
    }

    final LogicalKeyboardKey key = event.logicalKey;
    final bool open = _isOpen;
    final bool enter = key == LogicalKeyboardKey.enter || key == LogicalKeyboardKey.numpadEnter;
    final bool space = key == LogicalKeyboardKey.space;

    if (!open) {
      if (event is KeyRepeatEvent && (enter || space)) {
        return KeyEventResult.handled;
      }

      if (key == LogicalKeyboardKey.arrowDown || enter || (space && !_typeahead.typing)) {
        _setOpen(true, highlight: _selectedIndex ?? _firstEnabled());

        return KeyEventResult.handled;
      }

      if (key == LogicalKeyboardKey.arrowUp) {
        _setOpen(true, highlight: _selectedIndex ?? _firstEnabled(last: true));

        return KeyEventResult.handled;
      }
    } else {
      if (key == LogicalKeyboardKey.tab) {
        _tabOut(backwards: HardwareKeyboard.instance.isShiftPressed);

        return KeyEventResult.handled;
      }

      if (enter || (space && !_typeahead.typing)) {
        if (event is KeyDownEvent) {
          final int? highlight = _highlight;

          // A read-only list is read, and nothing in it is chosen.
          if (highlight != null && _enabledAt(highlight) && !_readOnly) {
            _chooseInList(highlight);
          }
        }

        return KeyEventResult.handled;
      }

      final int? current = _highlight;
      final int? moved = current == null
          ? switch (key) {
              LogicalKeyboardKey.arrowDown || LogicalKeyboardKey.home => _firstEnabled(),
              LogicalKeyboardKey.arrowUp || LogicalKeyboardKey.end => _firstEnabled(last: true),
              _ => null,
            }
          : nebaRovingTarget(
              event,
              current: current,
              count: widget.items.length,
              axis: Axis.vertical,
              textDirection: Directionality.of(context),
              loop: true,
              focusable: _enabledAt,
            );

      if (moved != null) {
        _moveHighlight(moved);

        return KeyEventResult.handled;
      }
    }

    final String? character = event.character;
    final bool modified =
        HardwareKeyboard.instance.isControlPressed ||
        HardwareKeyboard.instance.isMetaPressed ||
        HardwareKeyboard.instance.isAltPressed;

    // Typing at a closed trigger chooses, which a read-only one does not, and
    // nor does a multiple one: a letter that added to a set nobody can see
    // would be a choice made blind.
    if (character != null &&
        (open || (!_readOnly && !widget.multiple)) &&
        character.length == 1 &&
        character.codeUnitAt(0) >= 0x20 &&
        character.codeUnitAt(0) != 0x7F &&
        !modified) {
      final int? match = _typeahead.type(
        character,
        labels: _typeaheadLabels,
        current: open ? _highlight ?? _selectedIndex : _selectedIndex,
      );

      if (match != null) {
        if (open) {
          _moveHighlight(match);
        } else {
          _choose(match);
        }
      }

      return KeyEventResult.handled;
    }

    return KeyEventResult.ignored;
  }

  String _wordsOf(NebaSelectOption<T> option) => nebaPlainText(option.label) ?? '${option.value}';

  Widget _labelOf(NebaSelectOption<T> option) => option.label ?? Text('${option.value}');

  /// What the trigger writes for [chosen]: one option's label as it is, or
  /// several joined with commas, as plain [words] when every label is a
  /// [Text] and as the labels themselves otherwise. A multiple select is held
  /// at the width of its widest single label, so a longer list is cut short
  /// with an ellipsis rather than pushing the field wider with every choice.
  Widget? _writtenOf(List<NebaSelectOption<T>> chosen, String? words) {
    if (chosen.isEmpty) {
      return null;
    }

    if (chosen.length == 1) {
      return _labelOf(chosen.first);
    }

    if (chosen.every(
      (NebaSelectOption<T> option) => option.label == null || option.label is Text,
    )) {
      return Text(words!);
    }

    return Text.rich(
      TextSpan(
        children: <InlineSpan>[
          for (int i = 0; i < chosen.length; i++) ...<InlineSpan>[
            if (i > 0) const TextSpan(text: ', '),
            WidgetSpan(alignment: PlaceholderAlignment.middle, child: _labelOf(chosen[i])),
          ],
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final NebaTokens tokens = NebaTheme.of(context);
    final NebaDefaults defaults = NebaTheme.defaultsOf(context);
    final NebaVariant variant = widget.variant ?? defaults.variant ?? NebaVariant.outline;
    final NebaSize size = widget.size ?? defaults.size ?? NebaSize.md;
    final NebaDensity density = widget.density ?? defaults.density ?? NebaDensity.standard;
    final NebaLabelPlacement placement =
        widget.labelPlacement ?? defaults.labelPlacement ?? NebaLabelPlacement.top;
    final bool disabled = _disabled;
    final bool readOnly = widget.readOnly && !disabled;
    final bool invalid = widget.invalid ?? widget.error != null;
    final NebaColorRoles roles = tokens.roles(
      invalid ? NebaColor.danger : widget.color ?? NebaColor.primary,
    );
    final bool open = _isOpen && !disabled;
    final int? selected = _selectedIndex;
    final List<NebaSelectOption<T>> chosen = widget.multiple
        ? _chosenOptions
        : <NebaSelectOption<T>>[if (selected != null) widget.items[selected]];
    final String? words = chosen.isEmpty ? null : chosen.map(_wordsOf).join(', ');
    final Widget? written = _writtenOf(chosen, words);
    final Widget? label = widget.label;
    final Widget? placeholder = widget.placeholder;
    final Widget? startIcon = widget.startIcon;
    // The trigger is a button, so its label stands on the edge beside it
    // rather than inside it; with no label there is nothing to cut a notch
    // for.
    final bool notched = label != null && placement != NebaLabelPlacement.top;
    final bool rests = notched && placement == NebaLabelPlacement.float && startIcon == null;
    final double chevron = nebaNotchRestEnd(size, const <double>[1.2]);
    final NebaFieldSemantics semantics = NebaFieldSemantics.of(
      semanticLabel: widget.semanticLabel,
      label: label,
      description: widget.description,
      error: widget.error,
      placeholder: nebaPlainText(placeholder),
    );
    final double text = NebaScale.controlText[size]!;
    final double gap = NebaScale.gap[size]!;
    final TextStyle valueStyle = TextStyle(
      fontSize: text,
      height: NebaScale.controlLeading[size]! / text,
      leadingDistribution: TextLeadingDistribution.even,
    );

    Widget content(BuildContext context, bool focused) {
      Widget value;

      if (written != null) {
        value = written;
      } else if (placeholder != null) {
        // A resting label stands where the placeholder would be, so the
        // placeholder shows only once the label has risen.
        final bool hidden = rests && !focused && !open;

        value = TweenAnimationBuilder<Color?>(
          tween: ColorTween(end: hidden ? tokens.mutedFg.withValues(alpha: 0) : tokens.mutedFg),
          duration: nebaDuration(context, NebaScale.duration),
          curve: NebaScale.ease,
          builder: (BuildContext context, Color? color, Widget? child) {
            return DefaultTextStyle.merge(
              style: TextStyle(color: color),
              child: child!,
            );
          },
          child: placeholder,
        );
      } else {
        value = const SizedBox.shrink();
      }

      return Focus(
        focusNode: _triggerNode,
        autofocus: widget.autofocus,
        canRequestFocus: !disabled,
        onKeyEvent: _onKey,
        child: Row(
          spacing: gap,
          children: <Widget>[
            if (startIcon != null)
              NebaFieldAdornment(
                size: size,
                focused: false,
                accent: roles.accent,
                child: startIcon,
              ),
            Expanded(
              child: ExcludeSemantics(
                child: DefaultTextStyle.merge(
                  style: valueStyle,
                  maxLines: 1,
                  softWrap: false,
                  overflow: TextOverflow.ellipsis,
                  child: Align(alignment: AlignmentDirectional.centerStart, child: value),
                ),
              ),
            ),
            NebaFieldAdornment(
              size: size,
              focused: false,
              accent: roles.accent,
              child: NebaDisclosureChevron(open: open),
            ),
          ],
        ),
      );
    }

    Widget trigger = NebaFieldShell(
      variant: variant,
      size: size,
      density: density,
      roles: roles,
      elevation: widget.elevation ?? 0,
      disabled: disabled,
      readOnly: readOnly,
      keyboardRing: true,
      cursor: disabled
          ? SystemMouseCursors.forbidden
          : readOnly
          ? SystemMouseCursors.basic
          : SystemMouseCursors.click,
      notch: notched
          ? NebaFieldNotch(
              label: ExcludeSemantics(excluding: semantics.labelTaken, child: label),
              rests: rests,
              empty: chosen.isEmpty && !open,
              restEnd: chevron,
            )
          : null,
      builder: content,
    );

    if (disabled) {
      trigger = ExcludeFocus(child: trigger);
    } else {
      // A mouse opens it on the press going down, as Base UI's trigger does,
      // and a finger on the tap, so a scroll that starts on it opens nothing.
      trigger = Listener(
        onPointerDown: (PointerDownEvent event) {
          if (event.kind != PointerDeviceKind.touch && event.buttons == kPrimaryButton) {
            _togglePointer();
          }
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTapUp: (TapUpDetails details) {
            if (details.kind == PointerDeviceKind.touch) {
              _togglePointer();
            }
          },
          child: trigger,
        ),
      );
    }

    final Widget field = NebaFloating(
      open: open,
      onOpenChange: (bool next, NebaFloatingReason reason) => _setOpen(next),
      side: NebaSide.bottom,
      sideOffset: 6,
      moveFocus: true,
      width: NebaFloatingWidth.atLeastAnchor,
      maxHeight: nebaListMaxHeight,
      popup: _buildList(context, size: size, roles: roles, name: semantics.label),
      child: trigger,
    );

    final Widget sizer = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        // The trigger at the width of the longest thing it could say.
        Padding(
          padding: EdgeInsetsDirectional.only(
            start:
                NebaScale.paddingX[density]![size]! +
                (variant == NebaVariant.outline ? 1 : 0) +
                (startIcon == null ? 0 : text * 1.2 + gap),
            end:
                NebaScale.paddingX[density]![size]! +
                (variant == NebaVariant.outline ? 1 : 0) +
                chevron,
          ),
          child: NebaWidthSizer(
            style: valueStyle,
            samples: <Widget>[
              for (final NebaSelectOption<T> option in widget.items) _labelOf(option),
              ?placeholder,
              if (rests) label,
            ],
          ),
        ),
        if (notched)
          NebaNotchSizer(label: label, size: size, density: density, variant: variant)
        else if (label != null)
          NebaWidthSizer(
            style: TextStyle(fontSize: NebaScale.metaText[size], fontWeight: FontWeight.w500),
            samples: <Widget>[label],
          ),
      ],
    );

    // One node for the whole column: a button that says its value, and that
    // it opens a list by being expanded or collapsed.
    return Semantics(
      container: true,
      button: true,
      label: semantics.label,
      value: words,
      hint: semantics.hint,
      enabled: !disabled,
      expanded: open,
      readOnly: readOnly,
      validationResult: invalid
          ? SemanticsValidationResult.invalid
          : SemanticsValidationResult.none,
      onTap: disabled ? null : _togglePointer,
      child: NebaFieldWidth(
        width: 0,
        fullWidth: widget.fullWidth,
        sizer: sizer,
        child: NebaFieldColumn(
          size: size,
          semantics: semantics,
          errorColor: roles.accent,
          disabled: disabled,
          label: notched ? null : label,
          description: widget.description,
          error: widget.error,
          onLabelTap: _triggerNode.requestFocus,
          field: field,
        ),
      ),
    );
  }

  Widget _buildList(
    BuildContext context, {
    required NebaSize size,
    required NebaColorRoles roles,
    required String? name,
  }) {
    final List<NebaSelectOption<T>> items = widget.items;
    final NebaSelectIndicator indicator = _indicator;
    final bool ticked = indicator == NebaSelectIndicator.check;
    final List<Widget> children = <Widget>[];
    int index = 0;

    while (index < items.length) {
      final String? group = items[index].group;
      final List<Widget> run = <Widget>[];

      // A group is a run of adjacent options naming it.
      while (index < items.length && items[index].group == group) {
        final int at = index;
        final NebaSelectOption<T> option = items[at];
        final bool chosen = _isChosen(option.value);
        final Widget? mark = ticked
            ? (chosen ? NebaGlyph(NebaGlyphs.check) : null)
            : _NebaSelectRowControl(
                radio: indicator == NebaSelectIndicator.radio,
                marked: chosen,
                disabled: option.disabled,
                roles: roles,
              );

        run.add(
          NebaListRow(
            roles: roles,
            highlighted: at == _highlight,
            reveal: _reveal,
            selected: chosen,
            marksSelected: ticked,
            disabled: option.disabled,
            indicator: mark,
            semanticLabel: _wordsOf(option),
            onHover: () => _highlightFromPointer(at),
            onExit: () => _leaveFromPointer(at),
            onPressed: _readOnly ? null : () => _chooseInList(at),
            child: _labelOf(option),
          ),
        );
        index++;
      }

      if (group == null) {
        children.addAll(run);
      } else {
        children.add(
          Semantics(
            container: true,
            explicitChildNodes: true,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                NebaListHeading(label: group, size: size),
                ...run,
              ],
            ),
          ),
        );
      }
    }

    return Focus(
      focusNode: _listNode,
      onKeyEvent: _onKey,
      child: NebaListSheet(
        size: size,
        roles: roles,
        semanticLabel: name,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: children,
        ),
      ),
    );
  }
}

/// The checkbox or the radio a [NebaSelectIndicator.checkbox] or
/// [NebaSelectIndicator.radio] row draws in its gutter: a checkbox's square
/// or a radio's ring at the size the tick takes, drawn rather than wired.
///
/// The row is the option, and a control inside an option would be a second
/// thing to press, so this is a picture of the row's state: it takes no press
/// and no focus, and the row's own semantics say whether it is chosen. The
/// tick is drawn along its length and the dot grows from the centre, as a
/// checkbox's and a radio's do, so a row chosen while the list stays open
/// answers with the same motion the controls do.
class _NebaSelectRowControl extends StatelessWidget {
  const _NebaSelectRowControl({
    required this.radio,
    required this.marked,
    required this.disabled,
    required this.roles,
  });

  /// A ring with a dot, rather than a square with a tick.
  final bool radio;

  /// Whether the row is chosen.
  final bool marked;

  /// Whether the row is unavailable, which drops the family for grey.
  final bool disabled;

  /// The list's colour family.
  final NebaColorRoles roles;

  @override
  Widget build(BuildContext context) {
    final NebaTokens tokens = NebaTheme.of(context);
    final double extent = NebaScale.tickSize[NebaSize.sm]!;
    final NebaTickLook look = NebaTickLook.of(
      tokens: tokens,
      roles: roles,
      marked: marked,
      disabled: disabled,
      readOnly: false,
      hovered: false,
    );
    final BorderRadius corners = BorderRadius.circular(
      radio ? extent / 2 : NebaScale.tickRadius[NebaSize.sm]!,
    );
    final Widget mark = radio
        ? NebaTickDot(size: NebaSize.sm, shown: marked)
        : NebaTickMark(shape: marked ? NebaTickMarkShape.check : null);

    // Undyed and unfrosted, as the React package's row draws it: a blur
    // behind sixteen pixels on a sheet that is already frosted shows nothing.
    return ExcludeSemantics(
      child: NebaSheet(
        fill: look.fill,
        edge: look.edge,
        plate: NebaPlate.none,
        borderRadius: corners,
        blur: false,
        texture: false,
        child: SizedBox.square(
          // Inside the hairline, which takes a pixel on each side whether it
          // is drawn or not.
          dimension: extent - 2,
          child: NebaInk(color: look.ink, child: mark),
        ),
      ),
    );
  }
}
