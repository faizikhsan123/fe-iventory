import { isAxiosError } from "axios";
import { translateServerMessage } from "@/lib/serverMessages";

export const TOO_MANY_MESSAGE = "Too many attempts. Please wait a minute and try again.";
export const FORBIDDEN_MESSAGE = "You do not have access to perform this action.";

// Ambil pesan error yang ramah dari respons Laravel ({ errors: {field: [..]} } atau { message }).
// Pesan server berbahasa Indonesia diterjemahkan lewat peta; yang tak dikenal tampil apa adanya.
export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError(error)) {
    // 403 = role tidak diizinkan backend: pesan seragam "tidak punya akses"
    if (error.response?.status === 403) return FORBIDDEN_MESSAGE;
    // 429 = throttle backend (mis. ganti password 5x/menit)
    if (error.response?.status === 429) return TOO_MANY_MESSAGE;
    const data = error.response?.data;
    if (data?.errors)
      return (Object.values(data.errors).flat() as unknown[])
        .map((m) => translateServerMessage(String(m)))
        .join(", ");
    if (data?.message) return translateServerMessage(data.message as string);
  }
  return fallback;
};

/**
 * Error validasi Laravel (422) per field: { email: "The email has already been taken." }.
 * null bila bukan 422 / tidak ada `errors`.
 */
export const getFieldErrors = (error: unknown): Record<string, string> | null => {
  if (!isAxiosError(error) || error.response?.status !== 422) return null;
  const errors = error.response.data?.errors as Record<string, unknown> | undefined;
  if (!errors || typeof errors !== "object") return null;
  const out: Record<string, string> = {};
  for (const [field, messages] of Object.entries(errors)) {
    const first = Array.isArray(messages) ? messages[0] : messages;
    if (first) out[field] = translateServerMessage(String(first));
  }
  return Object.keys(out).length ? out : null;
};
