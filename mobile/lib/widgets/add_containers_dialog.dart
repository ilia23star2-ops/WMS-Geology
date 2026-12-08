/// Диалог добавления тар в партию печати (паритет web AddContainersDialog).
library;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/container.dart' as model;
import '../services/container_service.dart';
import '../utils/add_containers_filter.dart';
import 'place_card_sheet.dart';

/// Результат выбора: id тар и флаг force.
class AddContainersResult {
  const AddContainersResult({required this.ids, required this.force});
  final List<int> ids;
  final bool force;
}

class AddContainersDialog extends StatefulWidget {
  const AddContainersDialog({super.key, required this.excludedIds});

  /// Тары, уже добавленные в партию — в список не попадают.
  final Set<int> excludedIds;

  @override
  State<AddContainersDialog> createState() => _AddContainersDialogState();
}

class _AddContainersDialogState extends State<AddContainersDialog> {
  static const int _pageSize = 50;

  final TextEditingController _searchCtrl = TextEditingController();
  final Set<int> _selected = {};
  List<model.Container> _items = const [];
  int _count = 0;
  int _page = 1;
  bool _loading = true;
  bool _force = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final page = await context.read<ContainerService>().fetchList(
        page: _page,
        pageSize: _pageSize,
      );
      if (!mounted) return;
      setState(() {
        _items = excludeAdded<model.Container>(
          page.items,
          widget.excludedIds,
          (c) => c.id,
        );
        _count = page.count;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Не удалось загрузить тару.';
        _loading = false;
      });
    }
  }

  void _go(int delta) {
    final pages = addContainersPageCount(_count, _pageSize);
    final next = _page + delta;
    if (next < 1 || next > pages) return;
    setState(() => _page = next);
    _load();
  }

  void _confirm() {
    if (_selected.isEmpty) {
      setState(() => _error = 'Выберите хотя бы одну тару.');
      return;
    }
    Navigator.of(context)
        .pop(AddContainersResult(ids: _selected.toList(), force: _force));
  }

  @override
  Widget build(BuildContext context) {
    final query = _searchCtrl.text;
    final visible = _items
        .where(
          (c) => addContainerSearchMatch(
            query,
            number: c.containerNumber,
            id: c.id,
          ),
        )
        .toList();
    final pages = addContainersPageCount(_count, _pageSize);
    return AlertDialog(
      title: const Text('Добавить тары в партию'),
      content: SizedBox(
        width: 420,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: _searchCtrl,
              decoration: const InputDecoration(
                labelText: 'Поиск по номеру',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.search),
              ),
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                IconButton(
                  tooltip: 'Предыдущая страница',
                  onPressed: _loading || _page <= 1 ? null : () => _go(-1),
                  icon: const Icon(Icons.chevron_left),
                ),
                Text('Стр. $_page из $pages'),
                IconButton(
                  tooltip: 'Следующая страница',
                  onPressed: _loading || _page >= pages ? null : () => _go(1),
                  icon: const Icon(Icons.chevron_right),
                ),
                const Spacer(),
                Text('Выбрано: ${_selected.length}'),
              ],
            ),
            if (_error != null) ...[
              const SizedBox(height: 4),
              Text(
                _error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ],
            const SizedBox(height: 4),
            Flexible(
              child: _loading
                  ? const Center(
                      child: Padding(
                        padding: EdgeInsets.all(16),
                        child: CircularProgressIndicator(),
                      ),
                    )
                  : visible.isEmpty
                  ? const Padding(
                      padding: EdgeInsets.all(16),
                      child: Text('Ничего не найдено.'),
                    )
                  : ListView(
                      shrinkWrap: true,
                      children: [
                        for (final c in visible)
                          CheckboxListTile(
                            dense: true,
                            value: _selected.contains(c.id),
                            title: Text(
                              placeContainerLabel(c.containerNumber, c.id),
                            ),
                            subtitle: Text(c.statusLabel),
                            onChanged: (v) => setState(() {
                              if (v == true) {
                                _selected.add(c.id);
                              } else {
                                _selected.remove(c.id);
                              }
                            }),
                          ),
                      ],
                    ),
            ),
            CheckboxListTile(
              dense: true,
              value: _force,
              title: const Text('Добавить даже если в другой партии'),
              onChanged: (v) => setState(() => _force = v ?? false),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Отмена'),
        ),
        FilledButton(
          onPressed: _confirm,
          child: Text('Добавить (${_selected.length})'),
        ),
      ],
    );
  }
}
