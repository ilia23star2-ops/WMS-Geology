/// Карточка стопки напольного хранения (mobile-place-card).
/// Паритет web PlaceCardDialog: адрес, ярусы, тары, действия.
library;

import "package:flutter/material.dart";

import "../models/zone.dart";

/// Payload снятия тары с места (паритет web PlaceCardDialog).
Map<String, dynamic> placeRemovePayload() => <String, dynamic>{
  "floor_place": null,
  "floor_level": null,
  "status": "PENDING_PLACEMENT",
};

/// Подпись тары: номер или #id (паритет web).
/// offline-uuid-2: временный (отрицательный) id не показываем человеку.
String placeContainerLabel(String? number, int id) {
  if (number != null && number.isNotEmpty) return number;
  if (id < 0) return "Заготовка";
  return "#$id";
}

class PlaceCardSheet extends StatelessWidget {
  const PlaceCardSheet({super.key, required this.address, required this.place, required this.onOpen, required this.onMove, required this.onRemove, this.busy = false, this.error, this.onEditPlace, this.onDeletePlace});
  final String address;
  final ZoneSchemePlace? place;
  final void Function(int containerId) onOpen;
  final void Function(int containerId) onMove;
  final void Function(int containerId, String label) onRemove;
  final bool busy;
  final String? error;
  final VoidCallback? onEditPlace;
  final VoidCallback? onDeletePlace;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final levels = place?.levels ?? const <ZoneSchemeLevel>[];
    return AlertDialog(
      title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(address, style: theme.textTheme.titleMedium),
        Text("Комната / Зона / Ряд / Стопка", style: theme.textTheme.bodySmall),
      ]),
      content: SizedBox(
        width: 420,
        child: place == null
            ? Text("Место не найдено.")
            : levels.isEmpty
                ? Text("В стопке пока нет тар.")
                : ListView(shrinkWrap: true, children: [
                    if (error != null) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(error!, style: TextStyle(color: theme.colorScheme.error))),
                    for (final l in levels)
                      ListTile(
                        dense: true,
                        leading: Text("Ярус ${l.level}"),
                        title: Text(placeContainerLabel(l.number, l.containerId)),
                        subtitle: Text("${l.nz ?? "Без Н/З"} · ${l.research ?? "Без ТИ"}"),
                        trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                          IconButton(tooltip: "Открыть", icon: const Icon(Icons.visibility_outlined), onPressed: () => onOpen(l.containerId)),
                          IconButton(tooltip: "Переместить", icon: const Icon(Icons.place_outlined), onPressed: () => onMove(l.containerId)),
                          IconButton(tooltip: "Убрать с места", icon: const Icon(Icons.delete_outline), onPressed: busy ? null : () => onRemove(l.containerId, placeContainerLabel(l.number, l.containerId))),
                        ]),
                      ),
                  ]),
      ),
      actions: [
        if (onEditPlace != null) TextButton(onPressed: onEditPlace, child: const Text("Правка")),
        if (onDeletePlace != null) TextButton(onPressed: onDeletePlace, child: const Text("Удалить")),
        TextButton(onPressed: () => Navigator.pop(context), child: const Text("Закрыть")),
      ],
    );
  }
}
