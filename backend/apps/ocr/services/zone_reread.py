# Module: zone_reread.py
# Version: 1.1.0
# Description: Перечтение зоны OCR (П4 zone-reread): чистые хелперы
# (бокс кропа, разбор значения, средняя уверенность) + I/O-клиент:
# кроп Pillow во временный файл и вызов ocr_runner (тёплый демон).

import json
import os
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Sequence, Tuple

from PIL import Image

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
        return re.sub(r"[^0-9A-ZА-ЯЁ-]", "", text.upper())
    if zone_type == "research_type":
        return re.sub(r"\s+", " ", text.upper())
    return text


def crop_zone_to_temp(image_path: str, points: Sequence[Sequence[float]]) -> str:
    """Вырезать зону во временный JPEG; вернуть путь (удалляет вызывающий)."""
    with Image.open(image_path) as img:
        rgb = img.convert("RGB")
        box = zone_crop_box(points, rgb.width, rgb.height)
        crop = rgb.crop(box)
        fd, path = tempfile.mkstemp(suffix=".jpg", prefix="wms_zone_")
        os.close(fd)
        crop.save(path, format="JPEG", quality=92)
    return path


def reread_zone(image_path: str, points: Sequence[Sequence[float]], zone_type: str) -> dict:
    """Перечитать зону: кроп → ocr_runner (тёплый демон) → разбор значения."""
    crop_path = crop_zone_to_temp(image_path, points)
    try:
        proc = subprocess.run(
            [OCR_PYTHON, str(_RUNNER), crop_path],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
            timeout=REREAD_TIMEOUT,
        )
    except subprocess.TimeoutExpired:
        return {"text": "", "value": "", "confidence": 0.0, "error": "timeout перечтения зоны"}
    finally:
        try:
            os.unlink(crop_path)
        except OSError:
            pass
    if proc.returncode != 0:
        tail = (proc.stderr or proc.stdout or "")[-500:]
        return {"text": "", "value": "", "confidence": 0.0, "error": tail}
    try:
        data = json.loads(proc.stdout)
    except json.JSONDecodeError:
        return {"text": "", "value": "", "confidence": 0.0, "error": "не JSON от runner"}
    if data.get("error"):
        return {"text": "", "value": "", "confidence": 0.0, "error": data["error"]}
    text = data.get("text", "")
    return {
        "text": text,
        "value": parse_zone_value(zone_type, text),
        "confidence": mean_confidence(data.get("words") or []),
        "error": None,
    }