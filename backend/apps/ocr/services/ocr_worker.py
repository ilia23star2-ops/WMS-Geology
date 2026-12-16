"""Тёплый воркер распознавания (П1 ocr-speed-baseline, заход 3).

Демон держит модели EasyOCR в памяти и обслуживает запросы по локальному
TCP-порту: одна JSON-строка туда, одна обратно. Обрабатывает запросы
последовательно — это заодно снимает драку процессов за ядра при
пакетном распознавании.

Протокол и решение о фолбэке — чистые функции без easyocr, чтобы тесты
не тянули тяжёлые зависимости. EasyOCR импортируется только внутри
демона при старте.

П4 zone-reread-hints: запрос может нести options (allowlist/mag_ratio/
paragraph) — подсказки распознавания для одиночных цифр и дробей.
"""
import json
import os
import socket
import sys

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)

HOST = '127.0.0.1'
PORT = 51901
REQUEST_TIMEOUT = 120.0


def encode_request(image_path, options=None):
    payload = {'image_path': image_path}
    if options:
        payload['options'] = options
    return json.dumps(payload) + '\n'


def decode_request(line):
    data = json.loads(line)
    path = data.get('image_path') if isinstance(data, dict) else None
    if not isinstance(path, str) or not path:
        raise ValueError('bad request: image_path')
    options = data.get('options')
    return path, options if isinstance(options, dict) else {}


def readtext_kwargs(options):
    """Параметры readtext из options запроса (чистая функция, тестируется)."""
    kwargs = {'batch_size': 16, 'canvas_size': 1600}
    if not isinstance(options, dict):
        return kwargs
    if options.get('allowlist'):
        kwargs['allowlist'] = str(options['allowlist'])
    if options.get('mag_ratio'):
        kwargs['mag_ratio'] = float(options['mag_ratio'])
    if options.get('paragraph'):
        kwargs['paragraph'] = True
    return kwargs


def should_preprocess(options):
    """Препроцесс по умолчанию включён; для тары выключен (бинаризация стирает цифру)."""
    if not isinstance(options, dict):
        return True
    return bool(options.get("preprocess", True))


def unpack_result(item):
    """EasyOCR: тройка (bbox, text, conf) или пара при paragraph."""
    if len(item) == 3:
        return item[0], item[1], float(item[2])
    if len(item) == 2:
        return item[0], item[1], 0.0
    raise ValueError("bad readtext item")


def encode_response(payload):
    return json.dumps(payload) + '\n'


def decode_response(line):
    data = json.loads(line)
    if not isinstance(data, dict):
        raise ValueError('bad response')
    return data


def should_fallback(exc):
    """True, если ошибку надо лечить локальным легаси-путём."""
    return isinstance(exc, (OSError, ValueError))


def _read_line(conn):
    chunks = []
    while True:
        part = conn.recv(65536)
        if not part:
            break
        chunks.append(part)
        if b'\n' in part:
            break
    return b''.join(chunks).decode('utf-8')


def _process(reader, image_path, options=None):
    import contextlib
    import os
    import sys
    import time

    from bbox import safe_bbox
    from ocr_preprocess import preprocess_image
    from ocr_timings import build_timings

    preprocessed_path = None
    scale_x = 1.0
    scale_y = 1.0
    t_pre = time.perf_counter()
    try:
        if should_preprocess(options):
            preprocessed_path, scale_x, scale_y = preprocess_image(image_path)
            read_path = preprocessed_path
        else:
            read_path = image_path
    except Exception:
        read_path = image_path
    preprocess_s = time.perf_counter() - t_pre

    try:
        with contextlib.redirect_stdout(sys.stderr):
            t_read = time.perf_counter()
            results = reader.readtext(read_path, **readtext_kwargs(options))
            read_s = time.perf_counter() - t_read
    finally:
        if preprocessed_path and os.path.exists(preprocessed_path):
            try:
                os.unlink(preprocessed_path)
            except OSError:
                pass

    words = []
    full_text = []
    for item in results:
        bbox, text, conf = unpack_result(item)
        scaled = [[float(p[0]) * scale_x, float(p[1]) * scale_y] for p in bbox]
        words.append({
            'text': str(text),
            'confidence': float(conf),
            'bbox': safe_bbox(scaled),
        })
        full_text.append(str(text))

    timings = build_timings([
        ('preprocess', preprocess_s),
        ('reader_init', 0.0),
        ('readtext', read_s),
    ])
    return {'ok': True, 'text': ' '.join(full_text), 'words': words,
            'timings': timings}


def _serve():
    import easyocr
    import torch

    torch.set_num_threads(6)

    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        srv.bind((HOST, PORT))
    except OSError:
        return  # демон уже работает
    srv.listen(8)

    reader = easyocr.Reader(['ru', 'en'], gpu=False)
    while True:
        conn, _ = srv.accept()
        try:
            with conn:
                conn.settimeout(300)
                line = _read_line(conn)
                if not line:
                    continue
                try:
                    path, options = decode_request(line)
                    payload = _process(reader, path, options)
                except Exception as e:
                    import traceback
                    traceback.print_exc()
                    payload = {'ok': False, 'error': str(e)}
                conn.sendall(encode_response(payload).encode('utf-8'))
        except OSError:
            continue


if __name__ == '__main__':
    _serve()