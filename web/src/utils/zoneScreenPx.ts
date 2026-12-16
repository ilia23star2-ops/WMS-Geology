/** Пересчёт экранных пикселей в единицы viewBox фото (П2 zones-render, заход 1).
 *
 * SVG-оверлей имеет viewBox в пикселях оригинала, а отображается вписанным
 * размером base, умноженным на зум scale. Чтобы обводка и подписи зон имели
 * постоянную толщину и кегль на экране при любом вписывании и зуме, переводим
 * экранные пиксели в единицы viewBox. Чистая функция, покрывается тестами.
 */

/** Сколько единиц viewBox приходится на один экранный пиксель. */
export function unitsPerScreenPx(dimsW: number, baseW: number, scale: number): number {
    if (dimsW <= 0 || baseW <= 0 || scale <= 0) return 1;
    return dimsW / (baseW * scale);
}