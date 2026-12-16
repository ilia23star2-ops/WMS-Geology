/**
 * Суффикс причин ошибки для тултипа бокса слова на фото (reasons-visibility).
 * Анализатор уже считает errorReasons; оператор должен видеть, за что красный,
 * а не только «есть/нет в списке». Чистая логика, без UI — покрывается тестами.
 */
export function reasonsSuffix(reasons: string[] | undefined): string {
    if (!reasons || reasons.length === 0) return "";
    return " · причины: " + reasons.join("; ");
}