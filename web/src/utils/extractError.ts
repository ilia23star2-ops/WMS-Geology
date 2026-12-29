/**
 * Чистая функция: разбор полевых ошибок DRF (dict списков) и
 * non_field_errors. Возвращает читаемое сообщение или null.
 */
export function extractError(err: unknown): string | null {
  const anyErr = err as {
    response?: {
      data?: { error?: string; detail?: string } | Record<string, string[]>;
    };
  };
  const data = anyErr?.response?.data;
  if (!data || typeof data !== "object") return null;
  if ("error" in data && typeof data.error === "string") return data.error;
  if ("detail" in data && typeof data.detail === "string") return data.detail;
  if ("non_field_errors" in data && Array.isArray(data.non_field_errors)) {
    return (data.non_field_errors as string[]).join("; ");
  }
  const fieldErrors: string[] = [];
  for (const [field, msgs] of Object.entries(data)) {
    if (Array.isArray(msgs)) {
      fieldErrors.push(field + ": " + (msgs as string[]).join(", "));
    }
  }
  return fieldErrors.length > 0 ? fieldErrors.join("; ") : null;
}
