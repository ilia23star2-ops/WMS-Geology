/**
 * Применение правок OCR-слов (per-row, заход 10).
 * Фото с правками — источник правды для аудита/анализатора/зон:
 * иначе исправленные номера «не видны на фото», а мусор остаётся в missing.
 * Чистая логика, без UI — покрывается тестами.
 */
import type { OcrWord } from "../api/ocr";

export function applyWordEdits(words: OcrWord[], edits: Map<number, string>): OcrWord[] {
    if (edits.size === 0) return words;
    return words.map((w, i) => (edits.has(i) ? { ...w, text: edits.get(i) as string } : w));
}