import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/api_client.dart';
import 'package:wms_geology_mobile/services/sample_registry_service.dart';

/// Ответ grouped с одной группой.
Map<String, dynamic> _groupedJson() => {
  'count': 1,
  'page_size': 20,
  'results': [
    {
      'work_order': {'id': 1, 'number': '02-ТРАВ0243', 'type': 'current'},
      'research_type': {'id': 2, 'code': 'ГХ', 'name': 'Геохимия'},
      'total_samples': 1,
      'containers': [],
    },
  ],
};

ApiClient _client({bool offline = false, bool unauthorized = false}) {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) {
        if (offline) {
          return handler.reject(
            DioException(
              requestOptions: options,
              type: DioExceptionType.connectionError,
            ),
          );
        }
        if (unauthorized) {
          return handler.reject(
            DioException(
              requestOptions: options,
              response: Response(requestOptions: options, statusCode: 401),
              type: DioExceptionType.badResponse,
            ),
          );
        }
        return handler.resolve(
          Response(
            requestOptions: options,
            statusCode: 200,
            data: _groupedJson(),
          ),
        );
      },
    ),
  );
  return ApiClient(dioOverride: dio);
}

void main() {
  test('ключ: одинаковые фильтры дают одинаковый ключ', () {
    expect(
      groupedCacheKey(page: 2, status: 'ACTIVE'),
      groupedCacheKey(page: 2, status: 'ACTIVE'),
    );
  });

  test('ключ: разные фильтры дают разные ключи', () {
    expect(
      groupedCacheKey(status: 'ACTIVE') == groupedCacheKey(status: 'DISPOSED'),
      isFalse,
    );
  });

  test('id: положительный и стабильный', () {
    final id = groupedCacheId('1||||||0');
    expect(id, groupedCacheId('1||||||0'));
    expect(id > 0, isTrue);
  });

  test('fetchGrouped: онлайн сохраняет снимок в кэш', () async {
    final saved = <int>[];
    final svc = SampleRegistryService(
      api: _client(),
      saveGrouped: (id, json) async => saved.add(id),
      readGrouped: (id) async => null,
    );
    await svc.fetchGrouped();
    expect(saved.length, 1);
  });

  test('fetchGrouped: офлайн отдаёт снимок из кэша', () async {
    final key = groupedCacheKey();
    final svc = SampleRegistryService(
      api: _client(offline: true),
      saveGrouped: (id, json) async {},
      readGrouped: (id) async => {
        ..._groupedJson(),
        'id': id,
        '_cache_key': key,
      },
    );
    final res = await svc.fetchGrouped();
    expect(res.count, 1);
  });

  test('fetchGrouped: офлайн без кэша пробрасывает ошибку', () async {
    final svc = SampleRegistryService(
      api: _client(offline: true),
      saveGrouped: (id, json) async {},
      readGrouped: (id) async => null,
    );
    expect(() => svc.fetchGrouped(), throwsA(isA<ApiException>()));
  });

  test('fetchGrouped: чужой ключ кэша не подставляется', () async {
    final svc = SampleRegistryService(
      api: _client(offline: true),
      saveGrouped: (id, json) async {},
      readGrouped: (id) async => {
        ..._groupedJson(),
        'id': id,
        '_cache_key': 'другой',
      },
    );
    expect(() => svc.fetchGrouped(), throwsA(isA<ApiException>()));
  });
}
