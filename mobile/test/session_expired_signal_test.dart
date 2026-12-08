import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/api_client.dart';

/// Dio, отвечающий ошибкой с заданным статусом на любой запрос.
Dio _rejectingDio(int statusCode) {
  final dio = Dio(BaseOptions(baseUrl: 'http://test.local'));
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) => handler.reject(
        DioException(
          requestOptions: options,
          response: Response(requestOptions: options, statusCode: statusCode),
          type: DioExceptionType.badResponse,
        ),
        true,
      ),
    ),
  );
  return dio;
}

void main() {
  test('401 без успешного обновления даёт сигнал', () async {
    var calls = 0;
    final client = ApiClient(
      dioOverride: _rejectingDio(401),
      tokenRefresher: () async => null,
    );
    client.onSessionExpired = () => calls++;
    try {
      await client.get('/samples/');
    } on ApiException {
      // Ожидаемая ошибка.
    }
    expect(calls, 1);
  });

  test('403 (нет прав) сигнал не даёт', () async {
    var calls = 0;
    final client = ApiClient(
      dioOverride: _rejectingDio(403),
      tokenRefresher: () async => null,
    );
    client.onSessionExpired = () => calls++;
    try {
      await client.get('/samples/');
    } on ApiException {
      // Ожидаемая ошибка.
    }
    expect(calls, 0);
  });

  test('401 без рефрешера сигнал не даёт', () async {
    var calls = 0;
    final client = ApiClient(dioOverride: _rejectingDio(401));
    client.onSessionExpired = () => calls++;
    try {
      await client.get('/samples/');
    } on ApiException {
      // Ожидаемая ошибка.
    }
    expect(calls, 0);
  });
}
