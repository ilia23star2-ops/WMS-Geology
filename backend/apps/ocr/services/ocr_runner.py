"""Точка входа распознавания OCR (субпроцесс views).

П1 ocr-speed-baseline, заход 3: сначала пробуем тёплый демон
(ocr_worker.py) — модели уже в памяти; при недоступности демона
однократно поднимаем его; если и это не удалось — локальный
легаси-путь с загрузкой моделей в этом процессе.
"""
import sys
import os
import json
import contextlib
import socket
import subprocess
import time

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)

from ocr_timings import build_timings, format_timings
from ocr_worker import (
    HOST,
    PORT,
    REQUEST_TIMEOUT,
    encode_request,
    decode_response,
    should_fallback,
)

_DETACHED_PROCESS = 0x00000008


def _read_line(sock):
    chunks = []
    while True:
        part = sock.recv(65536)
        if not part:
            break
        chunks.append(part)
        if b'\n' in part:
            break
    return b''.join(chunks).decode('utf-8')


def _try_warm(image_path):
    """Запрос к тёплому демону; бросает исключение, если тот недоступен."""
    sock = socket.create_connection((HOST, PORT), timeout=2)
    try:
        sock.settimeout(REQUEST_TIMEOUT)
        sock.sendall(encode_request(image_path).encode('utf-8'))
        return decode_response(_read_line(sock))
    finally:
        sock.close()


def _spawn_worker():
    log = open(os.path.join(_THIS_DIR, 'ocr_worker.log'), 'ab')
    kwargs = {}
    if os.name == 'nt':
        kwargs['creationflags'] = _DETACHED_PROCESS
    subprocess.Popen(
        [sys.executable, os.path.join(_THIS_DIR, 'ocr_worker.py')],
        stdin=subprocess.DEVNULL, stdout=log, stderr=log, **kwargs,
    )


def _wait_worker(timeout=90):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            socket.create_connection((HOST, PORT), timeout=1).close()
            return True
        except OSError:
            time.sleep(0.5)
    return False


def _local_recognize(image_path):
    """Легаси-путь: модели грузятся здесь (дорого), но работает всегда."""
    import easyocr
    import torch

    from bbox import safe_bbox
    from ocr_preprocess import preprocess_image

    torch.set_num_threads(6)

    preprocessed_path = None
    scale_x = 1.0
    scale_y = 1.0
    t_pre = time.perf_counter()
    try:
        preprocessed_path, scale_x, scale_y = preprocess_image(image_path)
        read_path = preprocessed_path
    except Exception as e:
        print(f"[preprocess] fallback to original: {e}", file=sys.stderr)
        read_path = image_path
    preprocess_s = time.perf_counter() - t_pre

    try:
        with contextlib.redirect_stdout(sys.stderr):
            t_init = time.perf_counter()
            reader = easyocr.Reader(['ru', 'en'], gpu=False)
            init_s = time.perf_counter() - t_init
            t_read = time.perf_counter()
            results = reader.readtext(read_path, batch_size=16, canvas_size=1600)
            read_s = time.perf_counter() - t_read
    finally:
        if preprocessed_path and os.path.exists(preprocessed_path):
            try:
                os.unlink(preprocessed_path)
            except OSError:
                pass

    words = []
    full_text = []
    for bbox, text, conf in results:
        scaled = [[float(p[0]) * scale_x, float(p[1]) * scale_y] for p in bbox]
        words.append({
            "text": str(text),
            "confidence": float(conf),
            "bbox": safe_bbox(scaled),
        })
        full_text.append(str(text))

    timings = build_timings([
        ("preprocess", preprocess_s),
        ("reader_init", init_s),
        ("readtext", read_s),
    ])
    print("[timings] " + format_timings(timings), file=sys.stderr)
    return {"text": " ".join(full_text), "words": words, "timings": timings}


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No image path provided"}))
        sys.exit(1)

    image_path = sys.argv[1]
    if not os.path.exists(image_path):
        print(json.dumps({"error": "Image not found"}))
        sys.exit(1)

    result = None
    t_warm = time.perf_counter()
    try:
        result = _try_warm(image_path)
    except Exception as e:
        if not should_fallback(e):
            raise
        try:
            _spawn_worker()
            if _wait_worker():
                result = _try_warm(image_path)
        except Exception:
            result = None
    warm_s = time.perf_counter() - t_warm

    if result is not None and result.get('ok'):
        output = {
            "text": result["text"],
            "words": result["words"],
            "timings": result["timings"],
        }
        output["timings"]["transport_ms"] = int(round(warm_s * 1000))
        print(json.dumps(output))
        return

    output = _local_recognize(image_path)
    print(json.dumps(output))


if __name__ == '__main__':
    main()