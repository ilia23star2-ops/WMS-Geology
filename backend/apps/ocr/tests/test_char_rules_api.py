"""Тесты API выученных пар (rules-persist, заход 3)."""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient


@pytest.fixture
def client(db):
    user = get_user_model().objects.create_user(username='api', password='p')
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_post_learns_get_applies_after_two(client):
    r = client.post(
        '/api/v1/ocr/char-rules/',
        {'edits': [{'original': 'KBS1S9', 'clean': 'KBS159'}]},
        format='json',
    )
    assert r.status_code == 200
    assert r.data['learned'] == 1
    assert r.data['applied'] == []
    client.post(
        '/api/v1/ocr/char-rules/',
        {'edits': [{'original': 'KBS2S8', 'clean': 'KBS258'}]},
        format='json',
    )
    g = client.get('/api/v1/ocr/char-rules/')
    assert g.data['applied'] == [{'from': 'S', 'to': '5'}]


@pytest.mark.django_db
def test_post_bad_payload_400(client):
    r = client.post('/api/v1/ocr/char-rules/', {'edits': 'oops'}, format='json')
    assert r.status_code == 400


@pytest.mark.django_db
def test_requires_auth():
    c = APIClient()
    assert c.get('/api/v1/ocr/char-rules/').status_code in (401, 403)

@pytest.mark.django_db
def test_get_returns_rules_with_metadata(client):
    # learned-ui: экрану нужны все пары со счётчиками, а не только применённые.
    client.post(
        '/api/v1/ocr/char-rules/',
        {'edits': [{'original': 'KBS1O9', 'clean': 'KBS109'}]},
        format='json',
    )
    g = client.get('/api/v1/ocr/char-rules/')
    assert g.status_code == 200
    rules = g.data['rules']
    assert len(rules) == 1
    r = rules[0]
    assert r['from'] == 'O'
    assert r['to'] == '0'
    assert r['hit_count'] == 1
    assert r['applied'] is False
    assert r['created_by'] == 'api'


@pytest.mark.django_db
def test_reset_drops_rule_below_threshold(client):
    # learned-ui: откат снимает плохое правило без миграции (hit_count=0).
    for _ in range(3):
        client.post(
            '/api/v1/ocr/char-rules/',
            {'edits': [{'original': 'KBS1O9', 'clean': 'KBS109'}]},
            format='json',
        )
    gid = client.get('/api/v1/ocr/char-rules/').data['rules'][0]['id']
    assert client.get('/api/v1/ocr/char-rules/').data['applied'] == [{'from': 'O', 'to': '0'}]
    r = client.post(f'/api/v1/ocr/char-rules/{gid}/reset/', format='json')
    assert r.status_code == 200
    g = client.get('/api/v1/ocr/char-rules/')
    assert g.data['applied'] == []
    assert g.data['rules'][0]['hit_count'] == 0


@pytest.mark.django_db
def test_reset_unknown_rule_404(client):
    r = client.post('/api/v1/ocr/char-rules/999999/reset/', format='json')
    assert r.status_code == 404
