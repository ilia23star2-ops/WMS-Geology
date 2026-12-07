/// Партии печати (мобайл-партии-печати, паритет веб PrintBatchesPage).
///
/// Список партий: номер/тип/статус/тар/листов/создана. Пагинация 50.
/// Создание партии с выбором типа: Этикетки / Только QR.
library;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/print_batch.dart';
import '../providers/auth_provider.dart';
import '../services/print_batch_service.dart';
import 'print_batch_detail_screen.dart';

class PrintBatchesScreen extends StatefulWidget {
  const PrintBatchesScreen({super.key});

  @override
  State<PrintBatchesScreen> createState() => _PrintBatchesScreenState();
}

class _PrintBatchesScreenState extends State<PrintBatchesScreen> {
  static const int _pageSize = 50;

  int _page = 1;
  PrintBatchPage? _pageData;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  PrintBatchService get _service =>
      PrintBatchService(api: context.read<AuthProvider>().service.apiClient);

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await _service.fetchBatches(page: _page);
      if (!mounted) return;
      setState(() {
        _pageData = res;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Ошибка загрузки партий.';
        _loading = false;
      });
    }
  }

  Future<void> _openCreate() async {
    String selected = 'LABELS';
    final type = await showDialog<String>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx2, setSt) => AlertDialog(
          title: const Text('Новая партия печати'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Что печатать'),
              RadioGroup<String>(
                groupValue: selected,
                onChanged: (v) => setSt(() {
                  if (v != null) selected = v;
                }),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    RadioListTile<String>(
                      value: 'LABELS',
                      title: const Text('Этикетки (адаптивный размер)'),
                    ),
                    RadioListTile<String>(
                      value: 'QR_ONLY',
                      title: const Text('Только QR (сетка 8×11)'),
                    ),
                  ],
                ),
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Отмена')),
            FilledButton(onPressed: () => Navigator.pop(ctx, selected), child: const Text('Создать')),
          ],
        ),
      ),
    );
    if (type == null || !mounted) return;
    try {
      await _service.createBatch(type);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Партия создана.')));
      _loadData();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Не удалось создать партию.')));
    }
  }

  Future<void> _openBatch(PrintBatch b) async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => PrintBatchDetailScreen(batchId: b.id)));
    _loadData();
  }

  int get _totalPages {
    final c = _pageData?.count ?? 0;
    if (c == 0) return 1;
    return ((c + _pageSize - 1) ~/ _pageSize);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Партии печати'),
        backgroundColor: theme.colorScheme.inversePrimary,
        actions: [
          IconButton(
            tooltip: 'Обновить',
            icon: const Icon(Icons.refresh),
            onPressed: _loading ? null : _loadData,
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openCreate,
        icon: const Icon(Icons.add),
        label: const Text('Создать партию'),
      ),
      body: Column(
        children: [
          Expanded(child: _buildList(theme)),
          _buildPager(theme),
        ],
      ),
    );
  }

  Widget _buildList(ThemeData theme) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  Text(_error!, style: TextStyle(color: theme.colorScheme.error), textAlign: TextAlign.center),
                  const SizedBox(height: 8),
                  TextButton(onPressed: _loadData, child: const Text('Повторить')),
                ],
              ),
            ),
          ),
        ],
      );
    }
    final items = _pageData?.results ?? const <PrintBatch>[];
    if (items.isEmpty) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('Партий печати не найдено.'),
            ),
          ),
        ],
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.only(top: 4, bottom: 80),
      itemCount: items.length,
      separatorBuilder: (_, __) => const Divider(height: 1),
      itemBuilder: (_, i) => _batchTile(theme, items[i]),
    );
  }

  Widget _batchTile(ThemeData theme, PrintBatch b) {
    final typeLabel = kPrintTypeLabels[b.printType] ?? b.printType;
    final statusLabel = kPrintBatchStatusLabels[b.status] ?? b.status;
    return InkWell(
      onTap: () => _openBatch(b),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(b.batchNumber, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
                ),
                Chip(label: Text(statusLabel)),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              '$typeLabel · Тар: ${b.totalItems} · Листов: ${b.totalPages}',
              style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 2),
            Text('Создана: ${b.createdAt}', style: theme.textTheme.bodySmall),
          ],
        ),
      ),
    );
  }

  Widget _buildPager(ThemeData theme) {
    final total = _pageData?.count ?? 0;
    return Material(
      color: theme.colorScheme.surface,
      elevation: 2,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          child: Row(
            children: [
              Flexible(
                child: Text(
                  'Всего: $total',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall,
                ),
              ),
              const Spacer(),
              IconButton(
                icon: const Icon(Icons.chevron_left),
                onPressed: _loading || _page <= 1
                    ? null
                    : () {
                        setState(() => _page -= 1);
                        _loadData();
                      },
              ),
              Text('$_page / $_totalPages', style: theme.textTheme.bodySmall),
              IconButton(
                icon: const Icon(Icons.chevron_right),
                onPressed: _loading || _page >= _totalPages
                    ? null
                    : () {
                        setState(() => _page += 1);
                        _loadData();
                      },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
