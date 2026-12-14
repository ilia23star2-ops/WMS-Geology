"""Скип существующих номеров при approve (3.x-migration, approve-skip-existing).

Номер пробы не уникален глобально, но в рамках типа исследования
повторное создание не нужно: существующие seq вырезаются, непрерывные
остатки остаются отдельными группами (fill ждёт непрерывные диапазоны).
"""


def _canon(s):
    return (s or "").strip().upper().replace(" ", "")


def group_numbers(group):
    """Полные номера группы в порядке seq (формула как у fill)."""
    digits = int(group.get("sequence_digits") or 3)
    return [
        f"{group['prefix']}{group['middle']}{seq:0{digits}d}"
        for seq in range(int(group["sequence_from"]), int(group["sequence_to"]) + 1)
    ]


def split_groups_skipping_existing(groups, existing_numbers):
    """Вернуть (groups без существующих номеров, skipped_count)."""
    existing = {_canon(n) for n in existing_numbers}
    out = []
    skipped = 0
    for g in groups:
        nums = group_numbers(g)
        seqs = range(int(g["sequence_from"]), int(g["sequence_to"]) + 1)
        run_start = None
        prev_seq = None
        for seq, num in zip(seqs, nums):
            if _canon(num) in existing:
                skipped += 1
                if run_start is None:
                    continue
                out.append({**g, "sequence_from": run_start, "sequence_to": prev_seq})
                run_start = None
                prev_seq = None
                continue
            if run_start is None:
                run_start = seq
            prev_seq = seq
        if run_start is not None:
            out.append({**g, "sequence_from": run_start, "sequence_to": prev_seq})
    return out, skipped