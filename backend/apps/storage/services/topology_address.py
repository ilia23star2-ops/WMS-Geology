"""unlock-address: адрес ячейки в формате веба."""


def cell_full_address(tier, code: str) -> str:
    """Комната / Стеллаж / Секция / Ярус / Ячейка.

    Паритет с веб-функцией childAddress: части соединяются через " / ",
    пустые части пропускаются. Комната берётся по имени, остальные — по коду.
    """
    section = tier.section
    rack = section.rack
    room = rack.room
    parts = [room.name, rack.code, section.code, tier.code, code]
    cleaned = [str(p).strip() for p in parts if p is not None and str(p).strip()]
    return " / ".join(cleaned)
