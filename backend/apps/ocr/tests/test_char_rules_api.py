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