/// Диалог создания справочника/узла топологии (mobile-create-ux: паритет с веб).
///
/// Поля как в веб TopologyEntityDialog: номер/код, QR (section/cell),
/// полный адрес ячейки (автогенерация из пути, можно поправить),
/// тип ячейки, активна, уровень яруса, описание. Родитель = выбранный
/// узел (если один — авто) с понятным термином (Комната/Стеллаж/…).
/// Дети создаются сразу по плану (buildCreatePlan) с адресами.
library;

import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../models/catalog.dart";
import "../services/api_client.dart";
import "../services/catalog_service.dart";
import "../utils/create_plan.dart";

class CatalogCreateDialog extends StatefulWidget {
  const CatalogCreateDialog({super.key, required this.kind, this.laboratories = const [], this.parents = const [], this.addressPrefix});
  final String kind;
  final List<Laboratory> laboratories;
  final List<NamedCatalog> parents;
  final String? addressPrefix;
  @override
  State<CatalogCreateDialog> createState() => _CatalogCreateDialogState();
}

class _CatalogCreateDialogState extends State<CatalogCreateDialog> {
  final _codeCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _patternsCtrl = TextEditingController();
  final _prefixesCtrl = TextEditingController();
  final _sizeClassCtrl = TextEditingController(text: "M");
  final _maxCtrl = TextEditingController(text: "10");
  final _sectionsCtrl = TextEditingController(text: "1");
  final _tiersCtrl = TextEditingController(text: "4");
  final _cellsCtrl = TextEditingController(text: "3");
  final _addressCtrl = TextEditingController();
  final _qrCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _levelCtrl = TextEditingController();

  int? _laboratoryId;
  int? _parentId;
  bool _isCore = false;
  bool _isActive = true;
  String _cellType = "STANDARD";
  bool _submitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.parents.length == 1) _parentId = widget.parents.first.id;
  }

  bool get _isSite => widget.kind == "site";
  bool get _isResearchType => widget.kind == "research_type";
  bool get _isLaboratory => widget.kind == "laboratory";
  bool get _isContainerType => widget.kind == "container_type";
  bool get _isRoom => widget.kind == "room";
  bool get _isRack => widget.kind == "rack";
  bool get _isSection => widget.kind == "section";
  bool get _isTier => widget.kind == "tier";
  bool get _isCell => widget.kind == "cell";
  bool get _isCodeTopology => _isRack || _isSection || _isTier || _isCell;

  String _parentFieldFor(String kind) {
    switch (kind) {
      case "rack": return "room";
      case "section": return "rack";
      case "tier": return "section";
      case "cell": return "tier";
      default: return "parent";
    }
  }

  String get _parentTitle {
    switch (widget.kind) {
      case "rack": return "Комната";
      case "section": return "Стеллаж";
      case "tier": return "Секция";
      case "cell": return "Ярус";
      default: return "Родитель";
    }
  }

  String get _parentLabel {
    switch (widget.kind) {
      case "rack": return "комнату";
      case "section": return "стеллаж";
      case "tier": return "секцию";
      case "cell": return "ярус";
      default: return "родителя";
    }
  }

  String get _codeLabel {
    if (_isRack || _isSection) return "Номер *";
    if (_isTier) return "Обозначение яруса *";
    if (_isCell) return "Номер ячейки *";
    return "Короткий код *";
  }

  String get _codeHelper {
    if (_isRack) return "Попадёт в адрес и на схему: Стеллаж <номер>";
    if (_isSection) return "Попадёт в адрес и на схему: Секция <номер>";
    if (_isTier) return "Попадёт в адрес ячейки: Ярус <обозначение>";
    if (_isCell) return "Попадёт в адрес и на QR: Ячейка <номер>";
    return "Используется в Н/З и префиксах";
  }

  String get _codeHint {
    if (_isTier) return "A / B / C / D";
    if (_isCell) return "1 / 2 / 3";
    if (_isRack || _isSection) return "1 / 2 / 3";
    return "TST / ШЛ / ЛАБ-1";
  }

  String get _title {
    switch (widget.kind) {
      case "site": return "Новый участок";
      case "research_type": return "Новый тип исследования";
      case "laboratory": return "Новая лаборатория";
      case "container_type": return "Новый тип тары";
      case "room": return "Новая комната";
      case "rack": return "Новый стеллаж";
      case "section": return "Новая секция";
      case "tier": return "Новый ярус";
      case "cell": return "Новая ячейка";
      default: return "Новый справочник";
    }
  }

  @override
  void dispose() {
    _codeCtrl.dispose(); _nameCtrl.dispose(); _patternsCtrl.dispose(); _prefixesCtrl.dispose(); _sizeClassCtrl.dispose(); _maxCtrl.dispose(); _sectionsCtrl.dispose(); _tiersCtrl.dispose(); _cellsCtrl.dispose(); _addressCtrl.dispose(); _qrCtrl.dispose(); _descCtrl.dispose(); _levelCtrl.dispose();
    super.dispose();
  }

  List<String> _parseCommaList(String raw) => raw.split(",").map((s) => s.trim()).where((s) => s.isNotEmpty).toList(growable: false);

  int _count(TextEditingController c) {
    final v = int.tryParse(c.text.trim()) ?? 0;
    return v < 0 ? 0 : (v > 50 ? 50 : v);
  }

  void _onCodeChanged(String v) {
    if (_isCell && widget.addressPrefix != null) {
      _addressCtrl.text = childAddress(widget.addressPrefix!, v.trim());
    }
    setState(() {});
  }

  Future<void> _submit() async {
    if (_isCodeTopology && _parentId == null) {
      setState(() => _error = "Выберите $_parentLabel");
      return;
    }
    final name = _nameCtrl.text.trim();
    final nameRequired = _isSite || _isResearchType || _isLaboratory || _isContainerType || _isRoom;
    if (nameRequired && name.isEmpty) {
      setState(() => _error = "Название обязательно");
      return;
    }
    final code = _codeCtrl.text.trim();
    final codeRequired = _isSite || _isResearchType || _isLaboratory || _isCodeTopology;
    if (codeRequired && code.isEmpty) {
      setState(() => _error = "Заполните обозначение");
      return;
    }
    if (_isCell && _addressCtrl.text.trim().isEmpty) {
      setState(() => _error = "Полный адрес обязателен");
      return;
    }
    final qr = _qrCtrl.text.trim();
    final desc = _descCtrl.text.trim();
    final Map<String, dynamic> payload;
    if (_isSite) {
      payload = {"code": code, "name": name, "match_patterns": _parseCommaList(_patternsCtrl.text)};
    } else if (_isResearchType) {
      payload = {"code": code, "name": name};
    } else if (_isLaboratory) {
      payload = {"code": code, "name": name, "prefixes": _parseCommaList(_prefixesCtrl.text)};
    } else if (_isContainerType) {
      final max = int.tryParse(_maxCtrl.text.trim()) ?? 10;
      if (max < 1) {
        setState(() => _error = "Вместимость должна быть ≥ 1");
        return;
      }
      payload = {"name": name, if (_laboratoryId != null) "laboratory": _laboratoryId, "size_class": _sizeClassCtrl.text.trim(), "max_on_standard_pallet": max, "is_core": _isCore};
    } else if (_isRoom) {
      payload = {"name": name, "description": desc};
    } else if (_isRack) {
      payload = {"code": code, _parentFieldFor(widget.kind): _parentId, "description": desc};
    } else if (_isSection) {
      payload = {"code": code, _parentFieldFor(widget.kind): _parentId, "qr_code": qr.isEmpty ? null : qr, "description": desc};
    } else if (_isTier) {
      final lvl = int.tryParse(_levelCtrl.text.trim());
      payload = {"code": code, _parentFieldFor(widget.kind): _parentId, "level_number": lvl, "description": desc};
    } else if (_isCell) {
      payload = {"code": code, _parentFieldFor(widget.kind): _parentId, "full_address": _addressCtrl.text.trim(), "cell_type": _cellType, "qr_code": qr.isEmpty ? null : qr, "is_active": _isActive};
    } else {
      setState(() => _error = "Неизвестный тип справочника");
      return;
    }
    setState(() { _submitting = true; _error = null; });
    final service = context.read<CatalogService>();
    try {
      final created = await service.create(widget.kind, payload);
      if (!mounted) return;
      final steps = buildCreatePlan(widget.kind, sections: _count(_sectionsCtrl), tiers: _count(_tiersCtrl), cells: _count(_cellsCtrl));
      final ids = <int>[created.id];
      final base = widget.addressPrefix ?? "";
      final ownPrefix = _isCodeTopology ? childAddress(base, code) : base;
      final prefixOf = <String>[];
      var extra = 0;
      for (final st in steps) {
        final parent = st.parentStep == -1 ? ids[0] : ids[1 + st.parentStep];
        final parentPrefix = st.parentStep == -1 ? ownPrefix : prefixOf[st.parentStep];
        final p = <String, dynamic>{"code": st.code, _parentFieldFor(st.kind): parent};
        if (st.kind == "cell") {
          p["full_address"] = childAddress(parentPrefix, st.code);
          p["cell_type"] = "STANDARD";
          p["is_active"] = true;
        }
        final res = await service.create(st.kind, p);
        ids.add(res.id);
        prefixOf.add(childAddress(parentPrefix, st.code));
        extra++;
      }
      if (!mounted) return;
      final label = created.raw["name"] ?? created.raw["code"] ?? created.id;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(created.queued ? "Создано офлайн. Отправится при синхронизации." : "Создано: $label${extra > 0 ? " + автоматически: $extra" : ""}")));
      Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() { _submitting = false; _error = e.message; });
    } catch (e) {
      if (!mounted) return;
      setState(() { _submitting = false; _error = "Не удалось создать: $e"; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return AlertDialog(
      title: Text(_title),
      scrollable: true,
      content: SizedBox(
        width: 460,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_error != null) ...[
              DecoratedBox(decoration: BoxDecoration(color: theme.colorScheme.errorContainer, borderRadius: BorderRadius.circular(6)), child: Padding(padding: const EdgeInsets.all(8), child: Text(_error!, style: TextStyle(color: theme.colorScheme.onErrorContainer)))),
              const SizedBox(height: 12),
            ],
            if (_isCodeTopology) ...[
              if (widget.parents.isEmpty)
                Padding(padding: const EdgeInsets.only(bottom: 8), child: Text("Сначала создайте $_parentLabel — пока выбирать не из чего.", style: TextStyle(color: theme.colorScheme.error)))
              else if (widget.parents.length == 1)
                Padding(padding: const EdgeInsets.only(bottom: 8), child: InputDecorator(decoration: InputDecoration(border: const OutlineInputBorder(), isDense: true, labelText: _parentTitle), child: Text(widget.parents.first.label)))
              else
                DropdownButtonFormField<int?>(
                  initialValue: _parentId,
                  isExpanded: true,
                  decoration: InputDecoration(labelText: "$_parentTitle *", border: const OutlineInputBorder(), isDense: true),
                  items: widget.parents.map((p) => DropdownMenuItem<int?>(value: p.id, child: Text(p.label, overflow: TextOverflow.ellipsis, maxLines: 1))).toList(),
                  onChanged: (v) => setState(() => _parentId = v),
                ),
              const SizedBox(height: 8),
            ],
            if (_isSite || _isResearchType || _isLaboratory || _isCodeTopology) ...[
              TextField(controller: _codeCtrl, onChanged: _onCodeChanged, decoration: InputDecoration(labelText: _codeLabel, hintText: _codeHint, helperText: _codeHelper, border: const OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (!_isCodeTopology)
              TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: "Название *", border: OutlineInputBorder(), isDense: true)),
            if (_isTier) ...[
              TextField(controller: _levelCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Уровень (число)", hintText: "1, 2, 3, 4 (снизу вверх)", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isRack) ...[
              Row(children: [
                Expanded(child: TextField(controller: _sectionsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Секций (создадутся сразу)", hintText: "1", border: OutlineInputBorder(), isDense: true))),
                const SizedBox(width: 8),
                Expanded(child: TextField(controller: _tiersCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Ярусов в секции", hintText: "4", border: OutlineInputBorder(), isDense: true))),
              ]),
              const SizedBox(height: 8),
              TextField(controller: _cellsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Ячеек на ярус (создадутся сразу)", hintText: "3", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isSection) ...[
              TextField(controller: _tiersCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Ярусов (создадутся сразу)", hintText: "4", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
              TextField(controller: _cellsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Ячеек на ярус (создадутся сразу)", hintText: "3", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isTier) ...[
              TextField(controller: _cellsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Ячеек в ярусе (создадутся сразу)", hintText: "3", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isSection || _isCell) ...[
              TextField(controller: _qrCtrl, decoration: const InputDecoration(labelText: "QR-код (опционально)", hintText: "Например, WMSG:SECTION:12", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isCell) ...[
              TextField(controller: _addressCtrl, decoration: const InputDecoration(labelText: "Полный адрес *", helperText: "Автогенерация из пути. Можно поправить.", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                initialValue: _cellType,
                isExpanded: true,
                decoration: const InputDecoration(labelText: "Тип ячейки", border: OutlineInputBorder(), isDense: true),
                items: const [DropdownMenuItem(value: "STANDARD", child: Text("Обычная")), DropdownMenuItem(value: "CORE", child: Text("Керновая"))],
                onChanged: (v) => setState(() => _cellType = v ?? "STANDARD"),
              ),
              CheckboxListTile(value: _isActive, onChanged: (v) => setState(() => _isActive = v ?? true), title: const Text("Активна"), contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading, dense: true),
            ],
            if (!_isCell && !_isSite && !_isResearchType && !_isLaboratory && !_isContainerType) ...[
              TextField(controller: _descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: "Описание", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isSite) ...[
              TextField(controller: _patternsCtrl, decoration: const InputDecoration(labelText: "Паттерны распознавания (через запятую)", hintText: "TST, Тест", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isLaboratory) ...[
              TextField(controller: _prefixesCtrl, decoration: const InputDecoration(labelText: "Префиксы (через запятую)", hintText: "TAA-A, TAA-B", border: OutlineInputBorder(), isDense: true)),
              const SizedBox(height: 8),
            ],
            if (_isContainerType) ...[
              DropdownButtonFormField<int?>(
                initialValue: _laboratoryId,
                isExpanded: true,
                decoration: const InputDecoration(labelText: "Лаборатория", border: OutlineInputBorder(), isDense: true),
                items: [const DropdownMenuItem<int?>(value: null, child: Text("— общий тип —", overflow: TextOverflow.ellipsis)), ...widget.laboratories.map((l) => DropdownMenuItem<int?>(value: l.id, child: Text(l.label, overflow: TextOverflow.ellipsis, maxLines: 1)))],
                onChanged: (v) => setState(() => _laboratoryId = v),
              ),
              const SizedBox(height: 8),
              Row(children: [
                Expanded(child: TextField(controller: _sizeClassCtrl, decoration: const InputDecoration(labelText: "Размер", hintText: "S / M / L / XL", border: OutlineInputBorder(), isDense: true))),
                const SizedBox(width: 8),
                Expanded(child: TextField(controller: _maxCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: "Вместимость", hintText: "10", border: OutlineInputBorder(), isDense: true))),
              ]),
              CheckboxListTile(value: _isCore, onChanged: (v) => setState(() => _isCore = v ?? false), title: const Text("Керновый тип"), contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading, dense: true),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: _submitting ? null : () => Navigator.of(context).pop(), child: const Text("Отмена")),
        FilledButton(onPressed: _submitting ? null : _submit, child: _submitting ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Text("Создать")),
      ],
    );
  }
}
