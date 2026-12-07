/// Тесты `ContainerService` (c-7c, c-7e-2, c-9-container-list, c-9-container-create, c-2d-2, c-2d-2c, c-2d-2c-fix-1, c-8b, c-8b-status).
library;

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/container.dart';
import 'package:wms_geology_mobile/services/api_client.dart';
import 'package:wms_geology_mobile/services/container_service.dart';

class _MockApi extends Fake implements ApiClient {
  final List<MapEntry<String, Object?>> postCalls = [];
  Object? throwOnPost;
  Object? postData;

  final List<MapEntry<String, Object?>> patchCalls = [];
  Object? throwOnPatch;
  Object? patchData;

  final List<String> getCalls = [];
  final List<Map<String, dynamic>?> getQueryParams = [];
  Object? throwOnGet;
  Object? getData;

  @override
  Future<Response<T>> post<T>(String path, {Object? data}) async {
    postCalls.add(MapEntry(path, data));
    final e = throwOnPost;
    if (e != null) throw e;
    return Response<T>(
      requestOptions: RequestOptions(path: path),
      data: postData as T?,
    );
  }

  @override
  Future<Response<T>> patch<T>(String path, {Object? data}) async {
    patchCalls.add(MapEntry(path, data));
    final e = throwOnPatch;
    if (e != null) throw e;
    return Response<T>(
      requestOptions: RequestOptions(path: path),
      data: patchData as T?,
    );
  }

  @override
  Future<Response<T>> get<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
  }) async {
    getCalls.add(path);
    getQueryParams.add(queryParameters);
    final e = throwOnGet;
    if (e != null) throw e;
    return Response<T>(
      requestOptions: RequestOptions(path: path),
      data: getData as T,
    );
  }
}

class _EnqueueCall {
  _EnqueueCall(this.action, this.endpoint, this.payload, this.localRef);
  final String action;
  final String endpoint;
  final Map<String, dynamic> payload;
  final String? localRef;
}

class _LocationCall {
  _LocationCall(
    this.id,
    this.status,
    this.cellId,
    this.cellFullAddress,
    this.floorRoomId,
    this.floorRoomName,
  );
  final int id;
  final String status;
  final int? cellId;
  final String? cellFullAddress;
  final int? floorRoomId;
  final String? floorRoomName;
}

void main() {
  group('ContainerService.bulkPlace (c-7c + c-2d-2c + c-2d-2c-fix-1)', () {
    late _MockApi client;
    late List<_EnqueueCall> enqueued;
    late List<_LocationCall> locations;

    setUp(() {
      client = _MockApi();
      enqueued = [];
      locations = [];
    });

    ContainerService createService() {
      return ContainerService(
        client,
        enqueue:
            ({
              required String action,
              required String endpoint,
              required Map<String, dynamic> payload,
              String? localRef,
            }) async {
              enqueued.add(_EnqueueCall(action, endpoint, payload, localRef));
            },
        setPendingSync: (id, pending) async {},
        updateLocationLocal:
            (
              int id, {
              required String status,
              int? cellId,
              String? cellFullAddress,
              int? floorRoomId,
              String? floorRoomName,
            }) async {
              locations.add(
                _LocationCall(
                  id,
                  status,
                  cellId,
                  cellFullAddress,
                  floorRoomId,
                  floorRoomName,
                ),
              );
            },
      );
    }

    test('онлайн: POST уходит, результат online, очередь пуста', () async {
      final service = createService();
      final outcome = await service.bulkPlace(containerIds: [10], cellId: 5);

      expect(outcome, PlaceOutcome.online);
      expect(client.postCalls.length, 1);
      expect(client.postCalls.first.key, '/storage/containers/bulk-place/');
      expect(enqueued, isEmpty);
      expect(locations, isEmpty);
    });

    test('онлайн (на пол): body с floor_room_id', () async {
      final service = createService();
      final outcome = await service.bulkPlace(
        containerIds: [11, 12],
        floorRoomId: 3,
      );

      expect(outcome, PlaceOutcome.online);
      expect(client.postCalls.first.value, {
        'container_ids': [11, 12],
        'floor_room_id': 3,
      });
      expect(enqueued, isEmpty);
      expect(locations, isEmpty);
    });

    test('офлайн: POST в очередь, результат queued', () async {
      client.throwOnPost = ApiException(
        message: 'Не удалось подключиться к серверу',
        isNetworkError: true,
      );
      final service = createService();
      final outcome = await service.bulkPlace(containerIds: [10], cellId: 7);

      expect(outcome, PlaceOutcome.queued);
      expect(enqueued.length, 1);
      expect(enqueued.first.endpoint, '/storage/containers/bulk-place/');
      expect(enqueued.first.localRef, isNull);
    });

    test('офлайн: локальный кэш обновлён (status ACTIVE, место)', () async {
      client.throwOnPost = ApiException(
        message: 'timeout',
        isNetworkError: true,
      );
      final service = createService();
      await service.bulkPlace(
        containerIds: [10],
        cellId: 5,
        cellFullAddress: 'Ком1/A/S1/A/1',
      );

      expect(locations.length, 1);
      expect(locations.first.id, 10);
      expect(locations.first.status, 'ACTIVE');
      expect(locations.first.cellId, 5);
      expect(locations.first.cellFullAddress, 'Ком1/A/S1/A/1');
      expect(locations.first.floorRoomId, isNull);
    });

    test('офлайн (на пол): локальный кэш с floor_room', () async {
      client.throwOnPost = ApiException(
        message: 'timeout',
        isNetworkError: true,
      );
      final service = createService();
      await service.bulkPlace(
        containerIds: [20],
        floorRoomId: 4,
        floorRoomName: 'Комната 1',
      );

      expect(locations.length, 1);
      expect(locations.first.id, 20);
      expect(locations.first.status, 'ACTIVE');
      expect(locations.first.floorRoomId, 4);
      expect(locations.first.floorRoomName, 'Комната 1');
      expect(locations.first.cellId, isNull);
    });

    test('валидация (не network): исключение, очередь пуста', () async {
      client.throwOnPost = ApiException(
        message: 'cell_id: invalid',
        statusCode: 400,
        isNetworkError: false,
      );
      final service = createService();
      await expectLater(
        service.bulkPlace(containerIds: [10], cellId: 5),
        throwsA(isA<ApiException>()),
      );
      expect(enqueued, isEmpty);
      expect(locations, isEmpty);
    });

    test('ArgumentError: ни cellId, ни floorRoomId', () async {
      final service = createService();
      expect(() => service.bulkPlace(containerIds: [10]), throwsArgumentError);
      expect(client.postCalls, isEmpty);
      expect(enqueued, isEmpty);
    });

    test('ArgumentError: оба cellId и floorRoomId', () async {
      final service = createService();
      expect(
        () => service.bulkPlace(containerIds: [10], cellId: 5, floorRoomId: 2),
        throwsArgumentError,
      );
      expect(client.postCalls, isEmpty);
      expect(enqueued, isEmpty);
    });

    test('negative-ID: POST НЕ уходит, сразу в очередь + локально', () async {
      final service = createService();
      final outcome = await service.bulkPlace(
        containerIds: [-12345],
        cellId: 5,
        cellFullAddress: 'Ком1/A/S1/A/1',
      );

      expect(outcome, PlaceOutcome.queued);
      expect(client.postCalls, isEmpty);
      expect(enqueued.length, 1);
      expect(enqueued.first.localRef, '[-12345]');

      expect(locations.length, 1);
      expect(locations.first.id, -12345);
      expect(locations.first.status, 'ACTIVE');
      expect(locations.first.cellFullAddress, 'Ком1/A/S1/A/1');
    });

    test(
      'смешанные negatives+positives: очередь, localRef только negatives',
      () async {
        final service = createService();
        final outcome = await service.bulkPlace(
          containerIds: [-1, 5, -2],
          floorRoomId: 3,
          floorRoomName: 'Комната 1',
        );

        expect(outcome, PlaceOutcome.queued);
        expect(client.postCalls, isEmpty);
        expect(enqueued.length, 1);
        expect(enqueued.first.localRef, '[-1,-2]');
        expect(locations.length, 3);
        expect(locations.map((l) => l.id), [-1, 5, -2]);
        expect(locations.every((l) => l.status == 'ACTIVE'), true);
      },
    );
  });

  // c-8b: офлайн-редактирование шапки тары.
  group('ContainerService.update (c-8b)', () {
    late _MockApi client;
    late List<_EnqueueCall> enqueued;
    late List<MapEntry<int, Map<String, dynamic>>> localFieldUpdates;
    late List<MapEntry<int, bool>> pendingSyncs;

    setUp(() {
      client = _MockApi();
      enqueued = [];
      localFieldUpdates = [];
      pendingSyncs = [];
    });

    ContainerService createService() {
      return ContainerService(
        client,
        enqueue:
            ({
              required String action,
              required String endpoint,
              required Map<String, dynamic> payload,
              String? localRef,
            }) async {
              enqueued.add(_EnqueueCall(action, endpoint, payload, localRef));
            },
        setPendingSync: (id, pending) async {
          pendingSyncs.add(MapEntry(id, pending));
        },
        updateFieldsLocal: (id, fields) async {
          localFieldUpdates.add(MapEntry(id, fields));
        },
      );
    }

    test('онлайн: PATCH уходит, online, очередь пуста', () async {
      client.patchData = {
        'id': 10,
        'container_number': 'T-NEW',
        'container_type': 5,
        'status': 'PENDING_FILLING',
      };
      final payload = <String, dynamic>{
        'container_number': 'T-NEW',
        'container_type': 5,
        'comment': '',
      };
      final outcome = await createService().update(10, payload);

      expect(outcome, UpdateOutcome.online);
      expect(client.patchCalls.length, 1);
      expect(client.patchCalls.first.key, '/storage/containers/10/');
      expect(client.patchCalls.first.value, payload);
      expect(enqueued, isEmpty);
      expect(localFieldUpdates, isEmpty);
      expect(pendingSyncs, isEmpty);
    });

    test('офлайн: PATCH в очередь + локально + pendingSync', () async {
      client.throwOnPatch = ApiException(
        message: 'timeout',
        isNetworkError: true,
      );
      final payload = <String, dynamic>{
        'container_number': 'T-OFF',
        'comment': 'заметка',
        'container_type': 5,
      };
      final outcome = await createService().update(10, payload);

      expect(outcome, UpdateOutcome.queued);
      expect(enqueued.length, 1);
      expect(enqueued.first.action, 'PATCH');
      expect(enqueued.first.endpoint, '/storage/containers/10/');
      expect(enqueued.first.payload, payload);

      expect(localFieldUpdates.length, 1);
      expect(localFieldUpdates.first.key, 10);
      expect(localFieldUpdates.first.value, payload);

      expect(pendingSyncs.length, 1);
      expect(pendingSyncs.first.key, 10);
      expect(pendingSyncs.first.value, true);
    });

    test('валидация (не network): пробрасывается, очередь пуста', () async {
      client.throwOnPatch = ApiException(
        message: 'container_number: invalid',
        statusCode: 400,
        isNetworkError: false,
      );
      final service = createService();
      await expectLater(
        service.update(10, {'container_number': ''}),
        throwsA(isA<ApiException>()),
      );
      expect(enqueued, isEmpty);
      expect(localFieldUpdates, isEmpty);
      expect(pendingSyncs, isEmpty);
    });

    // c-8b-status: смена статуса.
    test('онлайн: payload со status → PATCH тело содержит status', () async {
      client.patchData = {'id': 10, 'status': 'ACTIVE'};
      final payload = <String, dynamic>{
        'container_number': 'T-001',
        'status': 'ACTIVE',
      };
      final outcome = await createService().update(10, payload);

      expect(outcome, UpdateOutcome.online);
      final sent = client.patchCalls.first.value as Map<String, dynamic>;
      expect(sent['status'], 'ACTIVE');
      expect(enqueued, isEmpty);
    });

    test(
      'офлайн: payload со status → очередь + localFieldUpdates получают status',
      () async {
        client.throwOnPatch = ApiException(
          message: 'timeout',
          isNetworkError: true,
        );
        final payload = <String, dynamic>{
          'container_number': 'T-001',
          'status': 'PENDING_PLACEMENT',
        };
        final outcome = await createService().update(10, payload);

        expect(outcome, UpdateOutcome.queued);
        expect(
          (enqueued.first.payload)['status'],
          'PENDING_PLACEMENT',
        );
        expect(
          (localFieldUpdates.first.value)['status'],
          'PENDING_PLACEMENT',
        );
        expect(pendingSyncs.first.value, true);
      },
    );
  });

  group('ContainerService.fetchHistory (c-7e-2)', () {
    late _MockApi client;
    late List<Map<String, dynamic>> cached;
    late List<Map<String, dynamic>> savedToCache;

    setUp(() {
      client = _MockApi();
      cached = [];
      savedToCache = [];
    });

    ContainerService createService() {
      return ContainerService(
        client,
        saveHistory: (containerId, items) async {
          savedToCache.addAll(items);
        },
        getCachedHistory: (_) async => cached,
      );
    }

    test('онлайн: возвращает с сервера, пишет в кэш', () async {
      client.getData = [
        {
          'id': 1,
          'action': 'CREATE',
          'action_display': 'Создана',
          'created_at': '2026-11-02T10:00:00Z',
        },
      ];
      final service = createService();
      final list = await service.fetchHistory(10);

      expect(list.length, 1);
      expect(list[0].action, 'CREATE');
      expect(savedToCache.length, 1);
      expect(client.getCalls, contains('/storage/containers/10/history/'));
    });

    test('офлайн с кэшем: возвращает кэш', () async {
      cached = [
        {
          'id': 3,
          'action': 'UPDATE',
          'action_display': 'Изменена',
          'created_at': '2026-11-02T09:00:00Z',
        },
      ];
      client.throwOnGet = ApiException(
        message: 'нет сети',
        isNetworkError: true,
      );
      final service = createService();
      final list = await service.fetchHistory(10);

      expect(list.length, 1);
      expect(list.first.action, 'UPDATE');
    });

    test('офлайн с пустым кэшем: [] без ошибки', () async {
      cached = [];
      client.throwOnGet = ApiException(
        message: 'нет сети',
        isNetworkError: true,
      );
      final service = createService();
      final list = await service.fetchHistory(999);
      expect(list, isEmpty);
    });

    test('валидация (не network): пробрасывается', () async {
      client.throwOnGet = ApiException(
        message: 'forbidden',
        statusCode: 403,
        isNetworkError: false,
      );
      final service = createService();
      await expectLater(service.fetchHistory(10), throwsA(isA<ApiException>()));
    });
  });

  group('ContainerService.fetchList (c-9-container-list)', () {
    late _MockApi client;
    late List<Map<String, dynamic>> cached;

    setUp(() {
      client = _MockApi();
      cached = [];
    });

    ContainerService createService() {
      return ContainerService(client, getAllCached: () async => cached);
    }

    test('онлайн: count + items', () async {
      client.getData = {
        'count': 1,
        'next': null,
        'previous': null,
        'results': [
          {
            'id': 1,
            'container_number': 'T-1',
            'container_type': 1,
            'status': 'ACTIVE',
          },
        ],
      };
      final page = await createService().fetchList(page: 1);

      expect(page.count, 1);
      expect(page.items.length, 1);
      expect(page.items[0].id, 1);
      expect(page.items[0].status, ContainerStatus.active);
      expect(client.getCalls, contains('/storage/containers/'));
    });

    test('онлайн: фильтры уходят в query', () async {
      client.getData = {
        'count': 0,
        'next': null,
        'previous': null,
        'results': <dynamic>[],
      };
      await createService().fetchList(
        page: 2,
        status: ContainerStatus.pendingPlacement,
        containerTypeId: 3,
        draftWorkOrderCoded: 'TST0001',
        draftResearchTypeId: 5,
      );

      final q = client.getQueryParams.last!;
      expect(q['page'], 2);
      expect(q['status'], 'PENDING_PLACEMENT');
      expect(q['container_type_id'], 3);
      expect(q['draft_work_order_coded'], 'TST0001');
      expect(q['draft_research_type_id'], 5);
    });

    test('офлайн: пустой кэш → пустая страница', () async {
      client.throwOnGet = ApiException(
        message: 'нет сети',
        isNetworkError: true,
      );
      final page = await createService().fetchList(page: 1);
      expect(page.count, 0);
      expect(page.items, isEmpty);
    });
  });

  group('ContainerService.bulkCreate (c-9-container-create + c-2d-2)', () {
    late _MockApi client;

    setUp(() {
      client = _MockApi();
    });

    ContainerService createService() => ContainerService(client);

    test('онлайн: POST .../bulk-create/, count + queued=false', () async {
      client.postData = {'total_containers': 2, 'created_containers': []};
      final result = await createService().bulkCreate(
        containers: [
          {'container_type_id': 5},
          {'container_type_id': 5},
        ],
        draftSiteId: 1,
        draftResearchTypeId: 2,
        draftWorkOrderCoded: 'TST0001',
        draftWorkOrderIncoming: '02-Тест001',
      );

      expect(result.count, 2);
      expect(result.queued, isFalse);
      expect(client.postCalls.length, 1);
      expect(client.postCalls.first.key, '/storage/containers/bulk-create/');
    });

    test(
      'без опциональных: draft_site_id и draft_research_type_id не шлём',
      () async {
        client.postData = {'total_containers': 1};
        await createService().bulkCreate(
          containers: [
            {'container_type_id': 5},
          ],
          draftWorkOrderCoded: 'TST0001',
        );

        // offline-uuid-2: uuid теперь добавляется всегда, поэтому проверяем
        // смысл контракта: опциональные draft-поля не отправляются.
        final sent = client.postCalls.first.value as Map<String, dynamic>;
        expect(sent.containsKey('draft_site_id'), isFalse);
        expect(sent.containsKey('draft_research_type_id'), isFalse);
        expect(sent['draft_work_order_coded'], 'TST0001');
        expect(sent['draft_work_order_incoming'], '');
        final cs = sent['containers'] as List;
        expect(cs.length, 1);
        expect((cs.first as Map)['container_type_id'], 5);
        expect((cs.first as Map)['uuid'], isA<String>());
      },
    );
  });

  // c-8b-status: обратное преобразование статуса (модель → API).
  group('containerStatusToApi + editableContainerStatuses (c-8b-status)', () {
    test('все 5 статусов → API-строки', () {
      expect(
        containerStatusToApi(ContainerStatus.pendingFilling),
        'PENDING_FILLING',
      );
      expect(
        containerStatusToApi(ContainerStatus.pendingPlacement),
        'PENDING_PLACEMENT',
      );
      expect(containerStatusToApi(ContainerStatus.active), 'ACTIVE');
      expect(containerStatusToApi(ContainerStatus.inTransit), 'IN_TRANSIT');
      expect(containerStatusToApi(ContainerStatus.issued), 'ISSUED');
    });

    test('unknown → null (не отправляем)', () {
      expect(containerStatusToApi(ContainerStatus.unknown), isNull);
    });

    test('editableContainerStatuses: 5 значений, без unknown', () {
      expect(editableContainerStatuses.length, 5);
      expect(
        editableContainerStatuses.contains(ContainerStatus.unknown),
        isFalse,
      );
    });
  });
}
