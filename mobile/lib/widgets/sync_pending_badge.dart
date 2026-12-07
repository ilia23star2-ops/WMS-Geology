/// Единая отметка несинхронизированных данных (offline-uuid-2).
///
/// Один вид во всех реестрах: иконка cloud_off с подсказкой
/// «Ожидает синхронизации» (compact) либо чип с той же подписью.
library;

import 'package:flutter/material.dart';

/// Подпись отметки — единая для всех экранов.
const String kSyncPendingLabel = 'Ожидает синхронизации';

/// Единое сообщение результата операции (offline-uuid-3б).
///
/// Базовый текст одинаков онлайн и офлайн; несинхронизированность
/// добавляется одной канонической фразой [kSyncPendingLabel].
String syncResultMessage({
  required String done,
  Object? subject,
  int? count,
  bool queued = false,
}) {
  final b = StringBuffer(done);
  if (count != null) {
    b.write(': ');
    b.write(count);
  } else if (subject != null && subject.toString().isNotEmpty) {
    b.write(': ');
    b.write(subject);
  }
  if (queued) {
    b.write(' · ');
    b.write(kSyncPendingLabel);
  }
  return b.toString();
}

class SyncPendingBadge extends StatelessWidget {
  const SyncPendingBadge({super.key, this.compact = true});

  /// true — иконка с подсказкой, false — чип с подписью.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    if (compact) {
      return const Tooltip(
        message: kSyncPendingLabel,
        child: Icon(Icons.cloud_off, color: Colors.orange, size: 20),
      );
    }
    return Chip(
      visualDensity: VisualDensity.compact,
      avatar: const Icon(Icons.cloud_off, size: 16, color: Colors.orange),
      label: const Text(kSyncPendingLabel),
    );
  }
}
