import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/auth_service.dart';
import 'package:wms_geology_mobile/services/token_storage.dart';

/// Хранилище токенов в памяти — без обращения к Keystore.
class _MemoryStorage extends TokenStorage {
  _MemoryStorage() : super(storage: const FlutterSecureStorage());

  String? accessToken = 'old-access';
  String? refreshToken = 'refresh-1';

  @override
  Future<String?> getAccess() async => accessToken;

  @override
  Future<String?> getRefresh() async => refreshToken;

  @override
  Future<void> setAccess(String access) async {
    accessToken = access;
  }

  @override
  Future<void> clear() async {
    accessToken = null;
    refreshToken = null;
  }
}

/// Фейковый /auth/refresh/: считает запросы, отдаёт access или 401.
Dio _fakeDio(void Function() onRefresh, {bool fail = false}) {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) {
        if (options.path != '/auth/refresh/') {
          return handler.reject(
            DioException(
              requestOptions: options,
              type: DioExceptionType.cancel,
            ),
          );
        }
        onRefresh();
        if (fail) {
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
            data: {'access': 'new-access'},
          ),
        );
      },
    ),
  );
  return dio;
}

void main() {
  test('refreshAccess: параллельные вызовы шлют один запрос', () async {
    var calls = 0;
    final service = AuthService(
      dio: _fakeDio(() => calls++),
      storage: _MemoryStorage(),
    );
    await Future.wait([service.refreshAccess(), service.refreshAccess()]);
    expect(calls, 1);
  });

  test('refreshAccess: успех возвращает новый access', () async {
    final service = AuthService(
      dio: _fakeDio(() {}),
      storage: _MemoryStorage(),
    );
    expect(await service.refreshAccess(), 'new-access');
  });

  test('refreshAccess: успех сохраняет access в хранилище', () async {
    final storage = _MemoryStorage();
    final service = AuthService(dio: _fakeDio(() {}), storage: storage);
    await service.refreshAccess();
    expect(storage.accessToken, 'new-access');
  });

  test('refreshAccess: отказ refresh не зацикливается', () async {
    var calls = 0;
    final service = AuthService(
      dio: _fakeDio(() => calls++, fail: true),
      storage: _MemoryStorage(),
    );
    await service.refreshAccess();
    expect(calls, 1);
  });

  test('refreshAccess: отказ refresh чистит токены', () async {
    final storage = _MemoryStorage();
    final service = AuthService(
      dio: _fakeDio(() {}, fail: true),
      storage: storage,
    );
    await service.refreshAccess();
    expect(storage.accessToken, isNull);
  });

  test('refreshAccess: пустой refresh не шлёт запрос', () async {
    var calls = 0;
    final storage = _MemoryStorage();
    storage.refreshToken = null;
    final service = AuthService(dio: _fakeDio(() => calls++), storage: storage);
    await service.refreshAccess();
    expect(calls, 0);
  });
}
