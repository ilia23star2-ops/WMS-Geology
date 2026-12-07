import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/db/catalog_dao.dart';
import 'package:wms_geology_mobile/services/api_client.dart';
import 'package:wms_geology_mobile/services/catalog_service.dart';
import 'package:wms_geology_mobile/services/sync_pusher.dart';
import 'package:wms_geology_mobile/services/zone_service.dart';

void main() {
  test('catalogParentId понимает зоны', () {
    expect(catalogParentId('zone', {'room': 7}), 7);
    expect(catalogParentId('zone_row', {'zone': 8}), 8);
    expect(catalogParentId('floor_place', {'row': 9}), 9);
  });
  test('withCatalogUuid добавляет uuid зонам', () {
    expect(withCatalogUuid('zone', {'code': '1'})['uuid'], isA<String>());
    expect(withCatalogUuid('zone_row', {'code': '1'})['uuid'], isA<String>());
    expect(withCatalogUuid('floor_place', {'code': 1})['uuid'], isA<String>());
  });
  test('zoneCatalogKind маппит виды диалога', () {
    expect(zoneCatalogKind('zone'), 'zone');
    expect(zoneCatalogKind('zone-row'), 'zone_row');
    expect(zoneCatalogKind('floor-place'), 'floor_place');
  });
  test('пушер узнаёт эндпоинты зон', () {
    expect(SyncPusher.catalogKindForEndpoint('/storage/zones/'), 'zone');
    expect(SyncPusher.catalogKindForEndpoint('/storage/zone-rows/'), 'zone_row');
    expect(SyncPusher.catalogKindForEndpoint('/storage/floor-places/'), 'floor_place');
  });
  test('createZoneEntity возвращает очередь из каталог-создания', () async {
    final api = ApiClient(baseUrl: 'http://x');
    final svc = ZoneService(
      api: api,
      createCatalog: (kind, payload) async => CreatedCatalogItem(id: -1, raw: <String, dynamic>{}, queued: true),
    );
    final res = await svc.createZoneEntity('zone', {'code': '1', 'room': 1});
    expect(res.queued, isTrue);
    expect(res.id, -1);
  });
}
