import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/sample_service.dart';

void main() {
  test('payload содержит оп-ид', () {
    final p = fillSamplesPayload(
      workOrderCoded: 'WO-1',
      researchTypeId: 1,
      sampleGroups: const [],
    );
    expect(p['op_id'], isA<String>());
    expect((p['op_id'] as String).length, 36);
  });
  test('переданный оп-ид сохраняется', () {
    final p = fillSamplesPayload(
      workOrderCoded: 'WO-1',
      researchTypeId: 1,
      sampleGroups: const [],
      opId: 'my-op-id',
    );
    expect(p['op_id'], 'my-op-id');
  });
  test('поля пейлоада маппятся', () {
    final p = fillSamplesPayload(
      containerNumber: 'C-1',
      workOrderCoded: 'WO-2',
      workOrderIncoming: 'INC',
      researchTypeId: 5,
      siteId: 7,
      sampleGroups: const [{'prefix': 'T'}],
      opId: 'op',
    );
    expect(p['container_number'], 'C-1');
    expect(p['work_order_coded'], 'WO-2');
    expect(p['research_type_id'], 5);
    expect(p['site_id'], 7);
  });
  test('пустые контейнер и участок не попадают', () {
    final p = fillSamplesPayload(
      workOrderCoded: 'WO-3',
      researchTypeId: 2,
      sampleGroups: const [],
      opId: 'op',
    );
    expect(p.containsKey('container_number'), isFalse);
    expect(p.containsKey('site_id'), isFalse);
  });
}
