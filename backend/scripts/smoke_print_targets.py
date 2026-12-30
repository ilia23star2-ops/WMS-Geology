"""print-batch-topology П1: smoke против живого сервера (device-check).

Запуск (из backend):
  poetry run python manage.py shell -c "exec(open('scripts/smoke_print_targets.py', encoding='utf-8').read())"

Создаёт временную партию QR_ONLY, гоняет add-targets / remove-target /
mark-ready / pdf, затем удаляет партию целиком (каскадом items).
Реальные ячейки/секции не меняются: PROTECT защищает их от удаления,
а удаление элементов партии на них не влияет.
"""
import json
import re
import urllib.error
import urllib.request

from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken

from apps.labels.models import PrintBatch
from apps.storage.models import Rack

BASE = 'http://127.0.0.1:8000/api/v1/labels/print-batches/'
results = []


def call(method, url, token, payload=None):
    data = json.dumps(payload).encode('utf-8') if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header('Authorization', 'Bearer ' + token)
    if data is not None:
        req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return resp.status, resp.headers.get('Content-Type', ''), resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get('Content-Type', ''), e.read()


def check(name, ok, detail=''):
    results.append((name, ok))
    print(('OK   ' if ok else 'FAIL ') + name + (' | ' + detail if detail else ''))


rack = Rack.objects.first()
if rack is None:
    print('FAIL нет стеллажей в БД — smoke невозможен')
else:
    user = get_user_model().objects.filter(username='admin').first()
    token = str(RefreshToken.for_user(user).access_token)
    batch_id = None
    try:
        st, ct, body = call('POST', BASE, token, {
            'print_type': 'QR_ONLY', 'name': 'SMOPE topology (temp)',
        })
        check('create QR_ONLY batch', st == 201, 'HTTP ' + str(st))
        if st == 201:
            batch_id = json.loads(body)['id']
            url = BASE + str(batch_id) + '/'
            st, ct, body = call('POST', url + 'add-targets/', token, {
                'rack_ids': [rack.id],
            })
            data = json.loads(body) if st == 200 else {}
            added = data.get('added', 0)
            check('add-targets rack expanded', st == 200 and added > 0,
                  'added=' + str(added))
            st, ct, body = call('POST', url + 'add-targets/', token, {
                'rack_ids': [rack.id],
            })
            data = json.loads(body) if st == 200 else {}
            check('repeat idempotent', st == 200 and data.get('added') == 0
                  and data.get('skipped') == added,
                  'skipped=' + str(data.get('skipped')))
            items = data.get('items', [])
            if len(items) > 1:
                st, ct, body = call('POST', url + 'remove-target/', token, {
                    'item_id': items[0]['id'],
                })
                check('remove-target', st == 200, 'HTTP ' + str(st))
            st, ct, body = call('POST', url + 'mark-ready/', token, {})
            check('mark-ready', st == 200, 'HTTP ' + str(st))
            st, ct, body = call('GET', url + 'pdf/', token)
            pages = [int(p) for p in re.findall(rb'/Count (\d+)', body)]
            check('pdf downloaded', st == 200 and 'pdf' in ct
                  and body[:4] == b'%PDF',
                  'HTTP ' + str(st) + ' pages=' + str(pages))
    finally:
        if batch_id is not None:
            PrintBatch.objects.filter(pk=batch_id).delete()
            print('CLEANUP temp batch deleted')

fails = [r for r in results if not r[1]]
print('SMOKE RESULT: ' + ('ALL OK' if results and not fails else 'HAS FAILURES'))