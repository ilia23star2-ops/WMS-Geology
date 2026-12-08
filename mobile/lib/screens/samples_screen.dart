/// Реестр проб (мобайл-реестр-проб, паритет веб SamplesPage + SamplesTreeTable).
///
/// Фильтры: номер пробы, тип исследования, участок, статус, утилизированные.
/// Дерево: Группа (Н/З + ТИ) → Тара → Проба. Пагинация групп по 20.
library;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/catalog.dart';
import '../models/sample_group.dart';
import '../providers/auth_provider.dart';
import '../services/catalog_service.dart';
import '../services/sample_registry_service.dart';
import '../services/sample_service.dart';
import '../widgets/sample_edit_dialog.dart';
import 'topology_screen.dart';
import '../widgets/place_card_sheet.dart';

class SamplesScreen extends StatefulWidget {
  const SamplesScreen({super.key});

  @override
  State<SamplesScreen> createState() => _SamplesScreenState();
}

class _SamplesScreenState extends State<SamplesScreen> {
  static const int _pageSize = 20;

  final _numberCtrl = TextEditingController();

  int? _researchTypeId;
  int? _siteId;
  String? _status;
  bool _showDisposed = false;
  String? _appliedNumber;

  int _page = 1;

  SamplesGroupedResponse? _data;
  bool _loading = true;
  String? _error;

  final Set<String> _expandedGroups = {};
  final Set<int> _expandedContainers = {};

  List<ResearchType> _researchTypes = const [];
  List<Site> _sites = const [];

  @override
  void initState() {
    super.initState();
    _loadLookups();
    _loadData();
  }

  @override
  void dispose() {
    _numberCtrl.dispose();
    super.dispose();
  }

  SampleRegistryService get _registry =>
      SampleRegistryService(api: context.read<AuthProvider>().service.apiClient);

  Future<void> _loadLookups() async {
    final catalog = context.read<CatalogService>();
    try {
      final results = await Future.wait<dynamic>([
        catalog.fetchResearchTypes(),
        catalog.fetchSites(),
      ]);
      if (!mounted) return;
      setState(() {
        _researchTypes = results[0] as List<ResearchType>;
        _sites = results[1] as List<Site>;
      });
    } catch (_) {
      // Справочники не критичны.
    }
  }

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await _registry.fetchGrouped(
        page: _page,
        sampleNumber: _appliedNumber,
        researchTypeId: _researchTypeId,
        siteId: _siteId,
        status: _status,
        showDisposed: _showDisposed,
      );
      if (!mounted) return;
      setState(() {
        _data = res;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Не удалось загрузить группы проб.';
        _loading = false;
      });
    }
  }

  void _applyNumberFilter() {
    setState(() {
      _appliedNumber = _numberCtrl.text.trim().isEmpty ? null : _numberCtrl.text.trim();
      _page = 1;
    });
    _loadData();
  }

  void _resetFilters() {
    _numberCtrl.clear();
    setState(() {
      _appliedNumber = null;
      _researchTypeId = null;
      _siteId = null;
      _status = null;
      _showDisposed = false;
      _page = 1;
    });
    _loadData();
  }

  void _toggleGroup(String key) {
    setState(() {
      if (_expandedGroups.contains(key)) {
        _expandedGroups.remove(key);
      } else {
        _expandedGroups.add(key);
      }
    });
  }

  void _toggleContainer(int id) {
    setState(() {
      if (_expandedContainers.contains(id)) {
        _expandedContainers.remove(id);
      } else {
        _expandedContainers.add(id);
      }
    });
  }

  int get _totalPages {
    final c = _data?.count ?? 0;
    if (c == 0) return 1;
    return ((c + _pageSize - 1) ~/ _pageSize);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Пробы'),
        backgroundColor: theme.colorScheme.inversePrimary,
        actions: [
          IconButton(
            tooltip: 'Обновить',
            icon: const Icon(Icons.refresh),
            onPressed: _loading ? null : _loadData,
          ),
        ],
      ),
      body: Column(
        children: [
          _buildFilters(theme),
          const Divider(height: 1),
          Expanded(child: _buildList(theme)),
          _buildPager(theme),
        ],
      ),
    );
  }

  Widget _buildFilters(ThemeData theme) {
    return Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _numberCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Номер пробы',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  onSubmitted: (_) => _applyNumberFilter(),
                ),
              ),
              IconButton(
                tooltip: 'Применить',
                icon: const Icon(Icons.search),
                onPressed: _applyNumberFilter,
              ),
              IconButton(
                tooltip: 'Сбросить',
                icon: const Icon(Icons.clear),
                onPressed: _resetFilters,
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<int?>(
                  initialValue: _researchTypeId,
                  isExpanded: true,
                  isDense: true,
                  decoration: const InputDecoration(labelText: 'Тип исследования', border: OutlineInputBorder()),
                  items: [
                    const DropdownMenuItem(value: null, child: Text('Все', overflow: TextOverflow.ellipsis)),
                    ..._researchTypes.map(
                      (rt) => DropdownMenuItem(value: rt.id, child: Text(rt.label, overflow: TextOverflow.ellipsis, maxLines: 1)),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() {
                      _researchTypeId = v;
                      _page = 1;
                    });
                    _loadData();
                  },
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: DropdownButtonFormField<int?>(
                  initialValue: _siteId,
                  isExpanded: true,
                  isDense: true,
                  decoration: const InputDecoration(labelText: 'Участок', border: OutlineInputBorder()),
                  items: [
                    const DropdownMenuItem(value: null, child: Text('Все', overflow: TextOverflow.ellipsis)),
                    ..._sites.map(
                      (s) => DropdownMenuItem(value: s.id, child: Text(s.label, overflow: TextOverflow.ellipsis, maxLines: 1)),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() {
                      _siteId = v;
                      _page = 1;
                    });
                    _loadData();
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String?>(
                  initialValue: _status,
                  isExpanded: true,
                  isDense: true,
                  decoration: const InputDecoration(labelText: 'Статус', border: OutlineInputBorder()),
                  items: [
                    const DropdownMenuItem(value: null, child: Text('Все', overflow: TextOverflow.ellipsis)),
                    ...kSampleStatusLabels.entries.map(
                      (e) => DropdownMenuItem(value: e.key, child: Text(e.value, overflow: TextOverflow.ellipsis, maxLines: 1)),
                    ),
                  ],
                  onChanged: (v) {
                    setState(() {
                      _status = v;
                      _page = 1;
                    });
                    _loadData();
                  },
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: CheckboxListTile(
                  value: _showDisposed,
                  onChanged: (v) {
                    setState(() {
                      _showDisposed = v ?? false;
                      _page = 1;
                    });
                    _loadData();
                  },
                  title: const Text('Утилизированные'),
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  dense: true,
                ),
              ),
            ],
          ),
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
    final groups = _data?.results ?? const <SampleGroup>[];
    if (groups.isEmpty) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('По текущим фильтрам групп не найдено.'),
            ),
          ),
        ],
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(12),
      itemCount: groups.length,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (_, i) => _buildGroup(theme, groups[i]),
    );
  }

  Widget _buildGroup(ThemeData theme, SampleGroup group) {
    final isExpanded = _expandedGroups.contains(group.key);
    final wo = group.workOrder;
    final woLabel = wo != null
        ? '${wo.number} (${kGroupWorkOrderTypeLabels[wo.type] ?? wo.type})'
        : 'Без Н/З';
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => _toggleGroup(group.key),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  Icon(isExpanded ? Icons.keyboard_arrow_down : Icons.keyboard_arrow_right),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(woLabel, style: const TextStyle(fontWeight: FontWeight.w600)),
                  ),
                  const SizedBox(width: 8),
                  Chip(label: Text('${group.researchType.code} — ${group.researchType.name}')),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(left: 48, right: 12, bottom: 8),
            child: Text(
              'Тар: ${group.containers.length} · Проб: ${group.totalSamples}',
              style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.onSurfaceVariant),
            ),
          ),
          if (isExpanded)
            for (final c in group.containers) _buildContainer(theme, c),
        ],
      ),
    );
  }

  Widget _buildContainer(ThemeData theme, GroupedContainer c) {
    final isExpanded = _expandedContainers.contains(c.container.id);
    // offline-uuid-3: единая подпись тары, временный id не показываем.
    final numberLabel = placeContainerLabel(c.container.number, c.container.id);
    final statusLabel = kGroupContainerStatusLabels[c.container.status] ?? c.container.status;
    return Container(
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: theme.dividerColor)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => _toggleContainer(c.container.id),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                children: [
                  Icon(
                    isExpanded ? Icons.keyboard_arrow_down : Icons.keyboard_arrow_right,
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  const Icon(Icons.inventory_2_outlined, size: 18),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text('Тара: $numberLabel', style: const TextStyle(fontWeight: FontWeight.w500)),
                  ),
                  Chip(label: Text(statusLabel)),
                  if (c.container.cellId != null)
                    IconButton(tooltip: 'К ячейке', visualDensity: VisualDensity.compact, icon: const Icon(Icons.place_outlined), onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => TopologyScreen(initialCellId: c.container.cellId)))),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(left: 58, right: 12, bottom: 8),
            child: Text(
              '${c.location} · Проб: ${c.samples.length}',
              style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.onSurfaceVariant),
            ),
          ),
          if (isExpanded)
            for (final s in c.samples) _buildSample(theme, s, c.container.id),
        ],
      ),
    );
  }

  Widget _buildSample(ThemeData theme, GroupedSampleBrief s, int containerId) {
    final statusLabel = kSampleStatusLabels[s.status] ?? s.status;
    return Container(
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: theme.dividerColor)),
      ),
      child: InkWell(
        onTap: () => _openSample(s, containerId),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            children: [
              const SizedBox(width: 40),
              const Icon(Icons.science_outlined, size: 18),
              const SizedBox(width: 6),
              Expanded(
                child: Text(s.sampleNumber, style: const TextStyle(fontFamily: 'monospace')),
              ),
              Chip(label: Text(statusLabel)),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openSample(GroupedSampleBrief s, int containerId) async {
    final isDisposed = s.status == 'DISPOSED';
    final action = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.sampleNumber),
        content: Text(kSampleStatusLabels[s.status] ?? s.status),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, 'edit'), child: const Text('Редактировать')),
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Закрыть')),
          if (isDisposed)
            FilledButton(onPressed: () => Navigator.pop(ctx, 'restore'), child: const Text('Восстановить'))
          else
            FilledButton(onPressed: () => Navigator.pop(ctx, 'dispose'), child: const Text('Утилизировать')),
        ],
      ),
    );
    if (action == 'edit') {
      await _editSample(s, containerId);
    } else if (action == 'restore') {
      await _restoreSample(s);
    } else if (action == 'dispose') {
      final reason = await _askDisposalReason();
      if (reason != null && reason.isNotEmpty) await _disposeSample(s, reason);
    }
  }

  /// mobile-registry-p1: полное редактирование пробы из реестра (паритет web).
  Future<void> _editSample(GroupedSampleBrief s, int containerId) async {
    final service = context.read<SampleService>();
    try {
      final full = await service.fetchById(s.id);
      if (!mounted) return;
      final saved = await showDialog<bool>(
        context: context,
        builder: (_) => SampleEditDialog(initial: full, containerId: containerId),
      );
      if (saved == true) _loadData();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Не удалось открыть пробу.')));
    }
  }

  Future<String?> _askDisposalReason() {
    final ctrl = TextEditingController();
    return showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Утилизировать пробу'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(labelText: 'Причина утилизации', border: OutlineInputBorder()),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Отмена')),
          FilledButton(onPressed: () => Navigator.pop(ctx, ctrl.text.trim()), child: const Text('Утилизировать')),
        ],
      ),
    );
  }

  Future<void> _disposeSample(GroupedSampleBrief s, String reason) async {
    try {
      await _registry.disposeSample(s.id, reason);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Проба утилизирована.')));
      _loadData();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Не удалось утилизировать пробу.')));
    }
  }

  Future<void> _restoreSample(GroupedSampleBrief s) async {
    try {
      await _registry.restoreSample(s.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Проба восстановлена.')));
      _loadData();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Не удалось восстановить пробу.')));
    }
  }
  Widget _buildPager(ThemeData theme) {
    final total = _data?.count ?? 0;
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
                  'Всего групп: $total',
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
