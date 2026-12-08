import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/api_client.dart';
import 'package:wms_geology_mobile/utils/session_expiry.dart';

void main() {
  test('401 не-сетевая ошибка — сессия истекла', () {
    final error = ApiException(message: 'Unauthorized', statusCode: 401);
    expect(isSessionExpiredError(error), isTrue);
  });

  test('401 при сетевом сбое — не истёкшая сессия', () {
    final error = ApiException(
      message: 'No connection',
      statusCode: 401,
      isNetworkError: true,
    );
    expect(isSessionExpiredError(error), isFalse);
  });

  test('403 (нет прав) — не истёкшая сессия', () {
    final error = ApiException(message: 'Forbidden', statusCode: 403);
    expect(isSessionExpiredError(error), isFalse);
  });

  test('500 (ошибка сервера) — не истёкшая сессия', () {
    final error = ApiException(message: 'Server error', statusCode: 500);
    expect(isSessionExpiredError(error), isFalse);
  });

  test('не ApiException — не истёкшая сессия', () {
    expect(isSessionExpiredError(FormatException('bad')), isFalse);
  });

  test('сообщение зовёт войти заново', () {
    expect(kSessionExpiredMessage, contains('войдите заново'));
  });
}
