"""П1 ocr-speed-baseline: протокол тёплого воркера (чистые функции)."""
import json

import pytest

from apps.ocr.services.ocr_worker import (
    decode_request,
    decode_response,
    encode_request,
    encode_response,
    should_fallback,
)


def test_request_roundtrip():
    line = encode_request('/tmp/a.jpg')
    assert decode_request(line) == '/tmp/a.jpg'


def test_decode_request_rejects_missing_path():
    with pytest.raises(ValueError):
        decode_request(json.dumps({'foo': 1}))


def test_response_roundtrip():
    payload = {'ok': True, 'text': 'x', 'words': [], 'timings': {}}
    assert decode_response(encode_response(payload)) == payload


def test_decode_response_rejects_non_dict():
    with pytest.raises(ValueError):
        decode_response('[1, 2]')


def test_should_fallback_on_connection_and_value_errors():
    assert should_fallback(ConnectionRefusedError())
    assert should_fallback(ValueError('bad json'))


def test_should_not_fallback_on_unrelated_error():
    assert not should_fallback(KeyError('x'))