"""Тайминги этапов распознавания (П1 ocr-speed-baseline).

Чистая логика: сбор и форматирование замеров, без I/O — покрывается тестами.
Нужна, чтобы видеть, сколько съедают загрузка моделей и детекция/распознавание,
и решать по цифрам, а не по ощущениям.
"""


def build_timings(stages):
    """[(имя этапа, секунды)] → {имя_ms: int, total_ms: int}.

    Отрицательные значения (сбой таймера) прижимаются к нулю.
    """
    out = {}
    total = 0
    for name, seconds in stages:
        ms = int(round(max(0.0, float(seconds)) * 1000))
        out[str(name) + '_ms'] = ms
        total += ms
    out['total_ms'] = total
    return out


def format_timings(timings):
    """Компактная строка для stderr: 'preprocess_ms=12 reader_init_ms=4200 ...'."""
    return ' '.join(f'{key}={value}' for key, value in timings.items())