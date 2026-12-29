/**
 * Коды сущностей по массиву id. Пусто или нет сопоставлений → «—».
 * Чистая функция для колонок CatalogsPage.
 */
export function codesByIds(
  ids: number[] | undefined,
  items: { id: number; code: string }[] | undefined,
): string {
  if (!ids || ids.length === 0) return "—";
  const codes = ids
    .map((id) => items?.find((x) => x.id === id)?.code ?? String(id))
    .filter((c) => c.length > 0);
  return codes.length === 0 ? "—" : codes.join(", ");
}
