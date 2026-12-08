import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/api_client.dart';
import 'package:wms_geology_mobile/services/zone_service.dart';

/// Клиент, у которого любой запрос падает сетевой ошибкой (офлайн).
ApiClient _offlineClient() {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) => handler.reject(
        DioException(
          requestOptions: options,
          type: DioExceptionType.connectionError,
        ),
      ),
    ),
  );
  return ApiClient(dioOverride: dio);
}

/// Клиент, отдающий заданный список по любому пути.
ApiClient _onlineClient(List<Map<String, dynamic>> items) {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) => handler.resolve(
        Response(requestOptions: options, statusCode: 200, data: items),
      ),
    ),
  );
  return ApiClient(dioOverride: dio);
}

void main() {
  test('fetchZones: онлайн сохраняет список в кэш вида zone', () async {
    final saved = <String>[];
    final svc = ZoneService(
      api: _onlineClient([
        {'id': 1, 'room': 2, 'code': 'Z1'},
      ]),
      saveCache: (kind, items) async => saved.add(kind),
      readCache: (kind) async => [],
    );
    await svc.fetchZones();
    expect(saved, ['zone']);
  });

  test('fetchZones: офлайн берёт зоны из кэша', () async {
    final svc = ZoneService(
      api: _offlineClient(),
      saveCache: (kind, items) async {},
      readCache: (kind) async => [
        {'id': 7, 'room': 2, 'code': 'Z9'},
      ],
    );
    final zones = await svc.fetchZones();
    expect(zones.single.code, 'Z9');
  });

  test('fetchZoneRows: офлайн берёт ряды из кэша вида zone_row', () async {
    final kinds = <String>[];
    final svc = ZoneService(
      api: _offlineClient(),
      saveCache: (kind, items) async {},
      readCache: (kind) async {
        kinds.add(kind);
        return [
          {'id': 3, 'zone': 7, 'code': '1', 'orientation': 'horizontal'},
        ];
      },
    );
    final rows = await svc.fetchZoneRows();
    expect(kinds, ['zone_row']);
    expect(rows.single.zone, 7);
  });

  test('fetchZones: офлайн с пустым кэшем даёт пустой список', () async {
    final svc = ZoneService(
      api: _offlineClient(),
      saveCache: (kind, items) async {},
      readCache: (kind) async => [],
    );
    expect(await svc.fetchZones(), isEmpty);
  });
}
