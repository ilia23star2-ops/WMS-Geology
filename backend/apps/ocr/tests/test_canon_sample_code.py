"""Тесты канонизации кода пробы и дедупа (ocr-quality-a)."""
from apps.ocr.services.canon import (
    canon_sample_code,
    dedupe_codes,
    split_code,
    strip_noise,
)

PREFIXES = ("KBS", "PNS", "KPD", "PTD", "NV")


def test_strip_noise_убирает_внутренние_пробелы():
    assert strip_noise("KBS114012 119") == "KBS114012119"


def test_strip_noise_убирает_пунктуацию():
    assert strip_noise("PNS-0650.1071") == "PNS06501071"


def test_strip_noise_убирает_табы_и_переносы():
    assert strip_noise("KPD5340\t02410\n") == "KPD534002410"


def test_split_code_делит_префикс_и_хвост():
    assert split_code("KBS114012119") == ("KBS", "114012119")


def test_split_code_оставляет_кириллицу_в_хвосте():
    assert split_code("KBS11401211б") == ("KBS", "11401211Б")


def test_реальный_kbs_со_пробелом():
    assert canon_sample_code("KBS114012 119", PREFIXES) == "KBS114012119"


def test_реальный_pns():
    assert canon_sample_code("PNS06501071", PREFIXES) == "PNS06501071"


def test_реальный_kpd():
    assert canon_sample_code("KPD534002410", PREFIXES) == "KPD534002410"


def test_реальный_ptd():
    assert canon_sample_code("PTD020085307", PREFIXES) == "PTD020085307"


def test_б_в_хвосте_становится_6():
    assert canon_sample_code("KBS11401211б", PREFIXES) == "KBS114012116"


def test_з_в_хвосте_становится_3_а_не_5():
    assert canon_sample_code("KBS1140121З9", PREFIXES) == "KBS114012139"


def test_о_в_хвосте_становится_0():
    assert canon_sample_code("PNSO6501071", PREFIXES) == "PNS06501071"


def test_кириллический_префикс_снапится_к_справочнику():
    assert canon_sample_code("КБС114012119", PREFIXES) == "KBS114012119"


def test_без_справочника_префикс_не_выдумывается():
    assert canon_sample_code("XYZ123") == "XYZ123"


def test_dedupe_убирает_повторы_сохраняя_порядок():
    codes = ["KBS1", "KBS2", "KBS1", "KBS3", "KBS2"]
    assert dedupe_codes(codes) == ["KBS1", "KBS2", "KBS3"]


def test_dedupe_отбрасывает_пустые():
    assert dedupe_codes(["", "KBS1", ""]) == ["KBS1"]