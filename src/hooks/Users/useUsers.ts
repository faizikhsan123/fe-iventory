import { useState } from "react";
import { AxiosInstance } from "@/lib/axios";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { useAsyncData } from "@/hooks/useAsyncData";
import { ROLES, ROLE_LABELS } from "@/lib/navigation";
import type { PageMeta } from "@/components/common/Pagination";
import type { OwnPasswordForm, PasswordForm, UserCreateForm, UserUpdateForm } from "@/schemas/User";

export type ManagedUser = {
  id: number;
  name: string;
  email: string;
  role: string | null; // role utama
  roles: string[];
  created_at: string | null;
};

export type RoleOption = { name: string; label: string };

export type ActionResult = { ok: true } | { ok: false; message: string; fieldErrors: Record<string, string> | null };

export const USERS_PER_PAGE = 10;

const FALLBACK_ROLES: RoleOption[] = ROLES.map((r) => ({ name: r, label: ROLE_LABELS[r] }));

/** Role utama user: `role` bila ada, kalau tidak elemen pertama `roles`. */
export const primaryRole = (u: Pick<ManagedUser, "role" | "roles">): string | null => u.role ?? u.roles?.[0] ?? null;

// Bentuk list sama dengan endpoint lain: { data: [...], meta: {...} }.
// Toleran bila backend mengirim paginator Laravel mentah di dalam `data`.
const toPage = (body: unknown): { items: ManagedUser[]; meta: PageMeta | null } => {
  const b = body as { data?: unknown; meta?: PageMeta };
  if (Array.isArray(b?.data)) return { items: b.data as ManagedUser[], meta: b.meta ?? null };
  const inner = b?.data as ({ data?: ManagedUser[] } & Partial<PageMeta>) | undefined;
  if (inner && Array.isArray(inner.data)) {
    const meta =
      inner.current_page !== undefined
        ? {
            current_page: inner.current_page,
            last_page: inner.last_page ?? 1,
            per_page: inner.per_page ?? USERS_PER_PAGE,
            total: inner.total ?? inner.data.length,
          }
        : null;
    return { items: inner.data, meta };
  }
  return { items: [], meta: null };
};

// ---------- daftar ----------
export const useUserList = (params: { search: string; role: string; page: number }, refreshKey: number) => {
  const { data, loading, error, isFetching } = useAsyncData(
    async (signal) => {
      const res = await AxiosInstance.get("/users", {
        params: {
          per_page: USERS_PER_PAGE,
          search: params.search || undefined,
          role: params.role || undefined,
          page: params.page,
        },
        signal,
      });
      return toPage(res.data);
    },
    [params.search, params.role, params.page, refreshKey],
    { errorMessage: "Failed to load users" },
  );

  return { data: data?.items ?? [], meta: data?.meta ?? null, loading, error, isFetching };
};

// ---------- pilihan role (GET /roles), fallback ke daftar lokal ----------
export const useRoleOptions = (): RoleOption[] => {
  const { data } = useAsyncData(
    async (signal) => {
      const res = await AxiosInstance.get("/roles", { signal });
      const list = res.data?.data as RoleOption[] | undefined;
      return Array.isArray(list) && list.length ? list : FALLBACK_ROLES;
    },
    [],
    { errorMessage: "Failed to load roles" },
  );
  return data ?? FALLBACK_ROLES;
};

export const roleLabel = (name: string | null, options: RoleOption[]): string => {
  if (!name) return "-";
  return options.find((o) => o.name === name)?.label ?? ROLE_LABELS[name as keyof typeof ROLE_LABELS] ?? name;
};

// ---------- tambah / ubah / reset password / hapus ----------
export const useUserActions = () => {
  const [saving, setSaving] = useState(false);

  const run = async (fn: () => Promise<unknown>, fallback: string): Promise<ActionResult> => {
    setSaving(true);
    try {
      await fn();
      return { ok: true };
    } catch (e) {
      return { ok: false, message: getErrorMessage(e, fallback), fieldErrors: getFieldErrors(e) };
    } finally {
      setSaving(false);
    }
  };

  const create = (form: UserCreateForm) =>
    run(() => AxiosInstance.post("/users", form), "Failed to create user");

  const update = (id: number, form: UserUpdateForm) =>
    run(() => AxiosInstance.put(`/users/${id}`, form), "Failed to update user");

  const resetPassword = (id: number, form: PasswordForm) =>
    run(() => AxiosInstance.put(`/users/${id}/password`, form), "Failed to reset password");

  const remove = (id: number) => run(() => AxiosInstance.delete(`/users/${id}`), "Failed to delete user");

  // untuk semua role: ganti password akun sendiri (throttle 5/menit di backend)
  const changeOwnPassword = (form: OwnPasswordForm) =>
    run(() => AxiosInstance.put("/me/password", form), "Failed to change password");

  return { saving, create, update, resetPassword, remove, changeOwnPassword };
};
