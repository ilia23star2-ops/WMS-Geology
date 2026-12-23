"""Пересчёт extracted/verdicts в raw_ocr_data (primary-clean).

Сервис чистый: без обращений к БД — вердикты передаёт вызывающий
(их строит views._zone_verdicts, которой нужны справочники из БД).
"""
from .mapping import extract_fields


def extract_for(raw, zones, sites, research_types, container_types, valid_prefixes):
    """Extracted по исправленному парсеру (без БД)."""
    return extract_fields(
        zones or [],
        raw or {},
        sites=sites,
        research_types=research_types,
        container_types=container_types,
        valid_prefixes=valid_prefixes,
    )


def build_extracted_raw(raw, extracted, verdicts):
    """Новый raw_ocr_data с подменёнными extracted и вердиктами."""
    new = dict(raw or {})
    new["extracted"] = extracted
    new["zone_verdicts"] = verdicts
    return new