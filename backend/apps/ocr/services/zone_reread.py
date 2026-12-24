# Module: zone_reread.py
# Version: 1.2.0
# Description: Перечтение зоны OCR (П4 zone-reread): чистые хелперы
# (бокс кропа, разбор значения, средняя уверенность, подсказки по типу)
# + I/O-клиент: кроп Pillow во временный файл, запрос тёплому демону
# с options (zone-reread-hints), фолбэк на ocr_runner без подсказок.

import json
import os
import re
import socket
import subprocess
import tempfile
from pathlib import Path
from typing import Sequence, Tuple

from PIL import Image

from .ocr_runner import _read_line, _wait_worker
from .ocr_worker import (
    HOST,
    PORT,
    REQUEST_TIMEOUT,
    decode_response,
    encode_request,
    should_fallback,
)

# Интерпретатор с easyocr (как в views.recognize); на другой машине — env OCR_PYTHON.
OCR_PYTHON = os.environ.get("OCR_PYTHON", r"D:\Dev\python312\python.exe")
_RUNNER = Path(__file__).with_name("ocr_runner.py")
REREAD_TIMEOUT = 120


def zone_crop_box(
    points: Sequence[Sequence[float]], width: int, height: int
) -> Tuple[int, int, int, int]:
    """bbox в пикселях (4 точки) → бокс кропа (x1, y1, x2, y2), обрезанный по фото."""
    if not points or width <= 0 or height <= 0:
        raise ValueError("нет bbox или размеров фото")
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    x1 = max(0, min(width, int(min(xs))))
    y1 = max(0, min(height, int(min(ys))))
    x2 = max(0, min(width, int(max(xs))))
    y2 = max(0, min(height, int(max(ys))))
    if x2 <= x1 or y2 <= y1:
        raise ValueError("пустая зона")
    return (x1, y1, x2, y2)


def mean_confidence(words: Sequence[dict]) -> float:
    """Средняя уверенность слов; пустой список → 0.0."""
    if not words:
        return 0.0
    return sum(float(w.get("confidence", 0.0)) for w in words) / len(words)


def options_for_zone(zone_type: str):
    """Подсказки распознавания по типу зоны (чистая функция, тестируется).

    Тара — одиночная цифра или дробь: без allowlist цифр OCR читает её
    буквой (замер: 'C', conf 0.17); с allowlist + mag_ratio 2 читает '3'.
    """
    if zone_type == "container_number":
        return {"allowlist": "0123456789/", "mag_ratio": 2.0, "preprocess": False}
    return None


def parse_zone_value(zone_type: str, raw_text: str) -> str:
    """Разбор ожидаемого значения зоны. Пустая строка = не разобрано.

    Номер тары: дробь «2/3»/«3/2» = «2-я тара из 3» → меньшее число;
    либо одиночная цифра; артефакты «№»/«N» отбрасываем (OCR их путает).
    Несколько раздельных цифр без дроби = неоднозначно → не разбираем.
    """
    text = (raw_text or "").strip()
    if not text:
        return ""
    if zone_type == "container_number":
        if "/" in text:
            nums = [int(p) for p in re.findall(r"\d+", text)]
            return str(min(nums)) if nums else ""
        groups = re.findall(r"\d+", text)
        return groups[0] if len(groups) == 1 else ""
    if zone_type in ("work_order_coded", "work_order_incoming"):
        return _clean_work_order(text)
    if zone_type == "research_type":
        return re.sub(r"\s+", " ", text.upper())
    return text


def crop_zone_to_temp(image_path: str, points: Sequence[Sequence[float]]) -> str:
    """Вырезать зону во временный JPEG; вернуть абсолютный путь."""
    with Image.open(image_path) as img:
        rgb = img.convert("RGB")
        box = zone_crop_box(points, rgb.width, rgb.height)
        crop = rgb.crop(box)
        fd, path = tempfile.mkstemp(suffix=".jpg", prefix="wms_zone_")
        os.close(fd)
        crop.save(path, format="JPEG", quality=92)
    return os.path.abspath(path)


def _spawn_worker():
    """Поднять демон интерпретатором с easyocr (OCR_PYTHON), не текущим venv."""
    log = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ocr_worker.log"), "ab")
    kwargs = {}
    if os.name == "nt":
        kwargs["creationflags"] = 0x00000008
    subprocess.Popen(
        [OCR_PYTHON, str(Path(__file__).with_name("ocr_worker.py"))],
        stdin=subprocess.DEVNULL, stdout=log, stderr=log, **kwargs,
    )


def _daemon_request(image_path: str, options) -> dict:
    """Один запрос тёплому демону: JSON-строка туда, одна обратно."""
    sock = socket.create_connection((HOST, PORT), timeout=2)
    try:
        sock.settimeout(REQUEST_TIMEOUT)
        sock.sendall(encode_request(image_path, options).encode("utf-8"))
        return decode_response(_read_line(sock))
    finally:
        sock.close()


def _runner_fallback(crop_path: str) -> dict:
    """Крайний фолбэк: ocr_runner отдельным процессом (без подсказок)."""
    try:
        proc = subprocess.run(
            [OCR_PYTHON, str(_RUNNER), crop_path],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
            timeout=REREAD_TIMEOUT,
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "timeout перечтения зоны"}
    if proc.returncode != 0:
        return {"ok": False, "error": (proc.stderr or proc.stdout or "")[-500:]}
    try:
        data = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return {"ok": False, "error": "не JSON от runner"}
    data["ok"] = not data.get("error")
    return data


def _recognize_crop(crop_path: str, options) -> dict:
    """Демон с подсказками → подъём демона → runner без подсказок."""
    try:
        return _daemon_request(crop_path, options)
    except Exception as exc:
        if not should_fallback(exc):
            raise
    try:
        _spawn_worker()
        if _wait_worker():
            return _daemon_request(crop_path, options)
    except Exception:
        pass
    return _runner_fallback(crop_path)


def reread_zone(image_path: str, points: Sequence[Sequence[float]], zone_type: str) -> dict:
    """Перечитать зону: кроп → демон с подсказками → разбор значения."""
    crop_path = crop_zone_to_temp(image_path, points)
    try:
        data = _recognize_crop(crop_path, options_for_zone(zone_type))
    finally:
        try:
            os.unlink(crop_path)
        except OSError:
            pass
    if not data.get("ok") or data.get("error"):
        return {
            "text": "", "value": "", "confidence": 0.0,
            "error": data.get("error") or "ошибка распознавания",
        }
    text = data.get("text", "")
    return {
        "text": text,
        "value": parse_zone_value(zone_type, text),
        "confidence": mean_confidence(data.get("words") or []),
        "words": data.get("words") or [],
        "error": None,
    }

def _clean_work_order(text: str) -> str:
    """Код Н/З: снять ярлык, двойники→цифры только в хвостовом цифровом блоке."""
    t = re.sub(r"[^0-9A-ZА-ЯЁ-]", "", text.upper())
    m = re.search(r"\d{2}-.*$", t)
    if not m:
        return t
    head, _, tail = m.group(0).partition("-")
    tail = re.sub(r"[^0-9ОЗБSILІ|]+$", "", tail)
    m2 = re.search(r"[0-9ОЗБSILІ|]+$", tail)
    if not m2:
        return m.group(0)
    digits = m2.group(0)
    letters = tail[: len(tail) - len(digits)]
    digits = digits.translate(str.maketrans({"О": "0", "З": "3", "Б": "6", "S": "5", "B": "8", "I": "1", "L": "1"}))
    return head + "-" + letters + digits
