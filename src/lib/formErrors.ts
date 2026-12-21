import { toastError } from "@/lib/toast";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

type FailedResult = { ok: false; message: string; fieldErrors: Record<string, string> | null };

/**
 * Petakan hasil gagal dari backend ke form: 422 -> error per field (hanya field yang ada di form).
 * Error aturan tanpa field form (mis. errors.user / errors.role dari backend), 403, 429, dll
 * dianggap "umum": dikembalikan sebagai pesan untuk FormAlert dan juga ditampilkan sebagai toast error
 * supaya tidak hilang diam-diam. Return pesan untuk FormAlert.
 */
export function applyServerErrors<T extends FieldValues>(
  result: FailedResult,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
): string {
  if (!result.fieldErrors) {
    toastError(result.message);
    return result.message;
  }
  const general: string[] = [];
  for (const [field, message] of Object.entries(result.fieldErrors)) {
    if ((fields as readonly string[]).includes(field)) setError(field as Path<T>, { type: "server", message });
    else general.push(message);
  }
  if (!general.length) return "Please fix the highlighted fields.";
  const message = general.join(", ");
  toastError(message);
  return message;
}
