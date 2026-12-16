"""П1 ocr-speed-baseline: протокол тёплого воркера (чистые функции).

П4 zone-reread-hints: decode_request возвращает пару (путь, options);
unpack_result терпит пары EasyOCR при paragraph (без confidence).
"""
import json

import pytest

from apps.ocr.services.ocr_worker import (
    decode_request,
    decode_response,
    encode_request,
    encode_response,
    readtext_kwargs,
    should_fallback,
    should_preprocess,
    unpack_result,
)


def test_request_roundtrip():
    line = encode_request('/tmp/a.jpg')
    assert decode_request(line) == ('/tmp/a.jpg', {})


def test_request_roundtrip_with_options():
    opts = {'allowlist': '0123456789/', 'mag_ratio': 2.0}
    line = encode_request('/tmp/a.jpg', opts)
    assert decode_request(line) == ('/tmp/a.jpg', opts)


def test_decode_request_rejects_missing_path():
    with pytest.raises(ValueError):
        decode_request(json.dumps({'foo': 1}))


def test_decode_request_non_dict_options_gives_empty():
    line = json.dumps({'image_path': '/tmp/a.jpg', 'options': 'x'})
    assert decode_request(line) == ('/tmp/a.jpg', {})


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


def test_readtext_kwargs_base_without_options():
    assert readtext_kwargs(None) == {'batch_size': 16, 'canvas_size': 1600}


def test_readtext_kwargs_hints_applied():
    opts = {'allowlist': '0123456789/', 'mag_ratio': 2.0}
    kw = readtext_kwargs(opts)
    assert kw['allowlist'] == '0123456789/'
    assert kw['mag_ratio'] == 2.0
    assert kw['batch_size'] == 16


def test_unpack_result_triple_keeps_confidence():
    bbox = [[0, 0], [1, 0], [1, 1], [0, 1]]
    assert unpack_result([bbox, '3', 0.9]) == (bbox, '3', 0.9)


def test_unpack_result_pair_paragraph_zero_conf():
    bbox = [[0, 0], [1, 0], [1, 1], [0, 1]]
    assert unpack_result([bbox, '3']) == (bbox, '3', 0.0)

def test_should_preprocess_default_true():
    assert should_preprocess(None) is True
    assert should_preprocess({}) is True


def test_should_preprocess_off_for_container():
    assert should_preprocess({"preprocess": False}) is False
