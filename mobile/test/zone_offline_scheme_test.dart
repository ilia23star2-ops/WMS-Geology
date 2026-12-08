import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/api_client.dart';
import 'package:wms_geology_mobile/services/zone_service.dart';

/// Схема зоны с одним рядом и одной стопкой.
Map<String, dynamic> _schemeJson() => {
  'id': 5,
  'code': 'Z1',
  'rows': [
    {
      'id': 9,
      'code': '1',
      'orientation': 'horizontal',
      'places': [
        {'id': 11, 'code': 1, 'count': 0, 'levels': []},
      ],
    },
  ],
};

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

/// Клиент, отдающий схему зоны.
ApiClient _onlineClient() {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) => handler.resolve(
        Response(requestOptions: options, statusCode: 200, data: _schemeJson()),
      ),
    ),
  );
  return ApiClient(dioOverride: dio);
}

/// Клиент, отдающий 401 (ошибка не-сети).
ApiClient _unauthorizedClient() {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) => handler.reject(
        DioException(
          requestOptions: options,
          response: Response(requestOptions: options, statusCode: 401),
          type: DioExceptionType.badResponse,
        ),
      ),
    ),
  );
  return ApiClient(dioOverride: dio);
}

void main() {
  test('fetchZoneScheme: онлайн сохраняет схему в кэш', () async {
    final saved = <int>[];
    final svc = ZoneService(
      api: _onlineClient(),
      saveScheme: (zoneId, json) async => saved.add(zoneId),
      readScheme: (zoneId) async => null,
    );
    await svc.fetchZoneScheme(5);
    expect(saved, [5]);
  });

  test('fetchZoneScheme: офлайн берёт схему из кэша', () async {
    final svc = ZoneService(
      api: _offlineClient(),
      saveScheme: (zoneId, json) async {},
      readScheme: (zoneId) async => _schemeJson(),
    );
    final scheme = await svc.fetchZoneScheme(5);
    expect(scheme.rows.single.places.single.code, 1);
  });

  test('fetchZoneScheme: офлайн без кэша пробрасывает ошибку', () async {
    final svc = ZoneService(
      api: _offlineClient(),
      saveScheme: (zoneId, json) async {},
      readScheme: (zoneId) async => null,
    );
    expect(() => svc.fetchZoneScheme(5), throwsA(isA<ApiException>()));
  });

  test('fetchZoneScheme: ошибка 401 не подменяется кэшем', () async {
    var reads = 0;
    final svc = ZoneService(
      api: _unauthorizedClient(),
      saveScheme: (zoneId, json) async {},
      readScheme: (zoneId) async {
        reads++;
        return _schemeJson();
      },
    );
    await expectLater(
      () => svc.fetchZoneScheme(5),
      throwsA(isA<ApiException>()),
    );
    expect(reads, 0);
  });
}
