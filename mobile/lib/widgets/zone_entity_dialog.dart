/// Диалог создания/правки зоны, ряда и стопки (zones-create-mobile).
/// Подписи и сценарий — как в web ZoneEntityDialog (единообразие интерфейсов).
library;

import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../providers/auth_provider.dart";
import "../services/zone_service.dart";

const Map<String, String> kZoneTitles = {
  "zone": "Зона",
  "zone-row": "Ряд зоны",
  "floor-place": "Стопка",
};

class ZoneEntityDialog extends StatefulWidget {
  const ZoneEntityDialog({super.key, required this.kind, required this.parentId, this.entityId, this.initialCode, this.initialName, this.initialOrientation, this.initialDescription});
  final String kind;
  final int parentId;
  final int? entityId;
  final String? initialCode;
  final String? initialName;
  final String? initialOrientation;
  final String? initialDescription;
  @override
  State<ZoneEntityDialog> createState() => _ZoneEntityDialogState();
}

class _ZoneEntityDialogState extends State<ZoneEntityDialog> {
  late final TextEditingController _code;
  late final TextEditingController _name;
  late final TextEditingController _description;
  late String _orientation;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _code = TextEditingController(text: widget.initialCode ?? "");
    _name = TextEditingController(text: widget.initialName ?? "");
    _description = TextEditingController(text: widget.initialDescription ?? "");
    _orientation = widget.initialOrientation == "vertical" ? "vertical" : "horizontal";
  }

  @override
  void dispose() {
    _code.dispose();
    _name.dispose();
    _description.dispose();
    super.dispose();
  }

  String get _codeLabel => widget.kind == "floor-place" ? "Номер стопки" : widget.kind == "zone" ? "Номер зоны" : "Номер ряда";

  String get _codeHint => widget.kind == "zone"
      ? "Попадёт в дерево и в адрес мест: Комната / Зона <номер> / Ряд / Стопка"
      : widget.kind == "zone-row"
          ? "Попадёт в адрес мест: Зона / Ряд <номер> / Стопка"
          : "Номер места в ряду";

  Future<void> _submit(ZoneService svc) async {
    final code = _code.text.trim();
    if (code.isEmpty) return;
    setState(() { _busy = true; _error = null; });
    final payload = zoneEntityPayload(kind: widget.kind, code: code, name: _name.text.trim(), orientation: _orientation, description: _description.text.trim(), parentId: widget.entityId == null ? widget.parentId : null);
    try {
      bool queued = false;
      if (widget.entityId == null) {
        final created = await svc.createZoneEntity(widget.kind, payload);
        queued = created.queued;
      } else {
        await svc.updateZoneEntity(widget.kind, widget.entityId!, payload);
      }
      if (!mounted) return;
      final kindTitle = kZoneTitles[widget.kind]!;
      // offline-uuid-4д: интерполяция недоступна в автогенерации блоков.
      // ignore: prefer_interpolation_to_compose_strings
      final message = kindTitle + " «" + code + "» " + (queued ? "создана. Ожидает синхронизации." : "сохранена.");
      Navigator.pop(context, message);
    } catch (_) {
      if (mounted) setState(() { _busy = false; _error = "Не удалось сохранить. Проверьте код (уникален в родителе)."; });
    }
  }

  @override
  Widget build(BuildContext context) {
    final svc = ZoneService(api: context.read<AuthProvider>().service.apiClient);
    final canSave = !_busy && _code.text.trim().isNotEmpty;
    return AlertDialog(
      title: Text("${widget.entityId == null ? "Создание" : "Правка"}: ${kZoneTitles[widget.kind]}"),
      content: SizedBox(
        width: 360,
        child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(controller: _code, onChanged: (_) => setState(() {}), decoration: InputDecoration(labelText: _codeLabel, helperText: _codeHint), keyboardType: widget.kind == "floor-place" ? TextInputType.number : TextInputType.text),
          if (widget.kind == "zone") TextField(controller: _name, decoration: const InputDecoration(labelText: "Название")),
          if (widget.kind == "zone-row") DropdownButtonFormField<String>(initialValue: _orientation, decoration: const InputDecoration(labelText: "Ориентация"), items: const [DropdownMenuItem(value: "horizontal", child: Text("Горизонтально")), DropdownMenuItem(value: "vertical", child: Text("Вертикально"))], onChanged: (v) => setState(() => _orientation = v ?? "horizontal")),
          TextField(controller: _description, decoration: const InputDecoration(labelText: "Описание"), minLines: 2, maxLines: 4),
          if (_error != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))),
        ])),
      ),
      actions: [
        TextButton(onPressed: _busy ? null : () => Navigator.pop(context), child: const Text("Отмена")),
        FilledButton(onPressed: canSave ? () => _submit(svc) : null, child: const Text("Сохранить")),
      ],
    );
  }
}
