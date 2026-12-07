/// Детали партии печати (мобайл-партии-печати, паритет веб PrintBatchDetailPage).
library;

import 'dart:io';

import 'package:flutter/material.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:provider/provider.dart';

import '../models/container.dart' as model;
import '../models/print_batch.dart';
import '../providers/auth_provider.dart';
import '../services/container_service.dart';
import '../services/print_batch_service.dart';
import '../widgets/place_card_sheet.dart';

class PrintBatchDetailScreen extends StatefulWidget {
  const PrintBatchDetailScreen({super.key, required this.batchId});
  final int batchId;
  @override
  State<PrintBatchDetailScreen> createState() => _PrintBatchDetailScreenState();
}

class _PrintBatchDetailScreenState extends State<PrintBatchDetailScreen> {
  PrintBatch? _batch;
  bool _loading = true;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  PrintBatchService get _service =>
      PrintBatchService(api: context.read<AuthProvider>().service.apiClient);

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final b = await _service.fetchBatch(widget.batchId);
      if (!mounted) return;
      setState(() { _batch = b; _loading = false; });
    } catch (_) {
      if (!mounted) return;
      setState(() { _error = 'Ошибка загрузки партии.'; _loading = false; });
    }
  }

  void _snack(String m) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));
  }

  Future<void> _run(Future<void> Function() fn, String err) async {
    setState(() => _busy = true);
    try {
      await fn();
      await _load();
    } catch (_) {
      _snack(err);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<bool> _confirm(String text) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(text),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Да')),
        ],
      ),
    );
    return ok == true;
  }

  Future<void> _download() async {
    setState(() => _busy = true);
    try {
      final bytes = await _service.downloadPdf(widget.batchId);
      final dir = await getTemporaryDirectory();
      final file = File('${dir.path}/batch-${widget.batchId}.pdf');
      await file.writeAsBytes(bytes, flush: true);
      await OpenFilex.open(file.path);
    } catch (_) {
      _snack('Не удалось скачать PDF.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _editName() async {
    final b = _batch;
    if (b == null) return;
    final ctrl = TextEditingController(text: b.name);
    final name = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Название партии'),
        content: TextField(controller: ctrl, decoration: const InputDecoration(labelText: 'Название', border: OutlineInputBorder())),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Отмена')),
          FilledButton(onPressed: () => Navigator.pop(ctx, ctrl.text.trim()), child: const Text('Сохранить')),
        ],
      ),
    );
    if (name == null) return;
    await _run(() => _service.updateBatch(widget.batchId, name: name), 'Не удалось сохранить название.');
  }

  Future<void> _addContainers() async {
    final b = _batch;
    if (b == null) return;
    final excluded = b.items.map((it) => it.container).toSet();
    List<model.Container> items = const [];
    try {
      final page = await context.read<ContainerService>().fetchList(page: 1, pageSize: 50);
      items = page.items.where((c) => !excluded.contains(c.id)).toList();
    } catch (_) {
      _snack('Не удалось загрузить тару.');
      return;
    }
    if (!mounted) return;
    final selected = <int>{};
    bool force = false;
    final ids = await showDialog<List<int>>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx2, setSt) => AlertDialog(
          title: const Text('Добавить тары'),
          content: SizedBox(
            width: 420,
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Flexible(child: ListView(shrinkWrap: true, children: [
                for (final c in items)
                  CheckboxListTile(
                    dense: true,
                    value: selected.contains(c.id),
                    title: Text(placeContainerLabel(c.containerNumber, c.id)),
                    onChanged: (v) => setSt(() { if (v == true) { selected.add(c.id); } else { selected.remove(c.id); } }),
                  ),
              ])),
              CheckboxListTile(dense: true, value: force, title: const Text('Добавить даже если в другой партии'), onChanged: (v) => setSt(() => force = v ?? false)),
            ]),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Отмена')),
            FilledButton(onPressed: () => Navigator.pop(ctx, selected.toList()), child: const Text('Добавить')),
          ],
        ),
      ),
    );
    if (ids == null || ids.isEmpty) return;
    await _run(() => _service.addContainers(widget.batchId, ids, force: force), 'Не удалось добавить тары.');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final b = _batch;
    return Scaffold(
      appBar: AppBar(title: Text(b?.batchNumber ?? 'Партия'), backgroundColor: theme.colorScheme.inversePrimary),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: TextStyle(color: theme.colorScheme.error)))
              : ListView(padding: const EdgeInsets.all(16), children: [
                  Row(children: [
                    Expanded(child: Text((b!.name.isNotEmpty ? b.name : b.batchNumber), style: theme.textTheme.titleLarge)),
                    IconButton(tooltip: 'Редактировать название', icon: const Icon(Icons.edit), onPressed: _editName),
                    Chip(label: Text(kPrintBatchStatusLabels[b.status] ?? b.status)),
                  ]),
                  const SizedBox(height: 12),
                  Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Тип печати: ${kPrintTypeLabels[b.printType] ?? b.printType}'),
                    Text('Тар в партии: ${b.totalItems}. Листов A4: ${b.totalPages == 0 ? '—' : b.totalPages}'),
                  ]))),
                  const SizedBox(height: 12),
                  Wrap(spacing: 8, runSpacing: 8, children: _actions(b)),
                  const SizedBox(height: 12),
                  Card(child: Column(children: [
                    for (final it in b.items)
                      ListTile(
                        dense: true,
                        leading: Text('${it.position}'),
                        title: Text(placeContainerLabel(it.containerNumber, it.container)),
                        trailing: b.status == 'DRAFT' ? IconButton(tooltip: 'Убрать из партии', icon: const Icon(Icons.delete_outline), onPressed: _busy ? null : () => _run(() => _service.removeContainer(widget.batchId, it.container), 'Не удалось убрать тару.')) : null,
                      ),
                  ])),
                ]),
    );
  }

  List<Widget> _actions(PrintBatch b) {
    final w = <Widget>[];
    if (b.status == 'DRAFT') {
      w.add(FilledButton.icon(onPressed: _busy ? null : _addContainers, icon: const Icon(Icons.add), label: const Text('Добавить тары')));
      w.add(FilledButton(onPressed: _busy || b.totalItems == 0 ? null : () => _run(() => _service.markReady(widget.batchId), 'Не удалось перевести партию в готовность.'), child: const Text('Перевести в «Готов к печати»')));
      w.add(OutlinedButton(onPressed: _busy ? null : () async { if (await _confirm('Отменить эту партию? Это действие нельзя отменить (партия перейдёт в статус «Отменён»).')) { await _run(() => _service.cancelBatch(widget.batchId), 'Не удалось отменить партию.'); } }, child: const Text('Отменить')));
      w.add(OutlinedButton(onPressed: _busy ? null : () async { if (await _confirm('Удалить эту партию? Действие необратимо (тары внутри останутся в системе).')) { await _delete(); } }, child: const Text('Удалить')));
    } else if (b.status == 'READY') {
      w.add(FilledButton.icon(onPressed: _busy ? null : _download, icon: const Icon(Icons.download), label: const Text('Скачать PDF')));
      w.add(OutlinedButton(onPressed: _busy ? null : () => _run(() => _service.markPrinted(widget.batchId), 'Не удалось отметить партию как напечатанную.'), child: const Text('Отметить как напечатанный')));
      w.add(OutlinedButton(onPressed: _busy ? null : () async { if (await _confirm('Отменить эту партию? Это действие нельзя отменить (партия перейдёт в статус «Отменён»).')) { await _run(() => _service.cancelBatch(widget.batchId), 'Не удалось отменить партию.'); } }, child: const Text('Отменить')));
    } else if (b.status == 'PRINTED') {
      w.add(OutlinedButton.icon(onPressed: _busy ? null : _download, icon: const Icon(Icons.download), label: const Text('Скачать PDF повторно')));
    } else if (b.status == 'CANCELLED') {
      w.add(const Text('Партия отменена.'));
      w.add(OutlinedButton(onPressed: _busy ? null : () async { if (await _confirm('Удалить эту партию? Действие необратимо (тары внутри останутся в системе).')) { await _delete(); } }, child: const Text('Удалить партию')));
    }
    return w;
  }

  Future<void> _delete() async {
    setState(() => _busy = true);
    try {
      await _service.deleteBatch(widget.batchId);
      if (!mounted) return;
      Navigator.of(context).pop();
    } catch (_) {
      _snack('Не удалось удалить партию.');
      if (mounted) setState(() => _busy = false);
    }
  }
}
