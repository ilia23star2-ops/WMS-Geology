/// Поле с контекстными подсказками (mobile-smart-suggestions).
/// Паритет веб SmartAutocomplete: freeSolo, фильтр по вхождению, appendOnSelect.
library;

import "package:flutter/material.dart";

/// Фильтр опций по вхождению без учёта регистра (паритет веб).
List<String> filterSmartOptions(List<String> options, String input) {
  final query = input.toLowerCase();
  final filtered = options.where((o) => o.toLowerCase().contains(query)).toList();
  if (input.isNotEmpty && !filtered.contains(input)) return [...filtered, input];
  return filtered;
}

class SmartSuggestionField extends StatefulWidget {
  const SmartSuggestionField({super.key, required this.label, required this.controller, required this.options, this.loading = false, this.helperText, this.appendOnSelect, this.errorText, this.onSubmitted});
  final String label;
  final TextEditingController controller;
  final List<String> options;
  final bool loading;
  final String? helperText;
  final String? appendOnSelect;
  final String? errorText;
  final VoidCallback? onSubmitted;
  @override
  State<SmartSuggestionField> createState() => _SmartSuggestionFieldState();
}

class _SmartSuggestionFieldState extends State<SmartSuggestionField> {
  final FocusNode _focus = FocusNode();

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  void _apply(String selection) {
    var value = selection;
    final suffix = widget.appendOnSelect;
    if (suffix != null && !value.endsWith(suffix)) value = value + suffix;
    widget.controller.text = value;
    widget.controller.selection = TextSelection.collapsed(offset: value.length);
  }

  @override
  Widget build(BuildContext context) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      RawAutocomplete<String>(
        textEditingController: widget.controller,
        focusNode: _focus,
        optionsBuilder: (text) => filterSmartOptions(widget.options, text.text),
        onSelected: _apply,
        fieldViewBuilder: (context, controller, focusNode, onFieldSubmitted) => TextField(
          controller: controller,
          focusNode: focusNode,
          decoration: InputDecoration(labelText: widget.label, helperText: widget.helperText, errorText: widget.errorText, border: const OutlineInputBorder(), isDense: true),
          onSubmitted: (_) { onFieldSubmitted(); widget.onSubmitted?.call(); },
        ),
        optionsViewBuilder: (context, onSelected, options) => Align(
          alignment: Alignment.topLeft,
          child: Material(
            elevation: 4,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 200, maxWidth: 400),
              child: ListView(
                shrinkWrap: true,
                padding: EdgeInsets.zero,
                children: [
                  for (final o in options)
                    InkWell(onTap: () => onSelected(o), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8), child: Text(o))),
                ],
              ),
            ),
          ),
        ),
      ),
      if (widget.loading)
        Padding(padding: const EdgeInsets.only(top: 4, left: 12), child: Text("Загрузка подсказок…", style: Theme.of(context).textTheme.bodySmall)),
    ]);
  }
}
