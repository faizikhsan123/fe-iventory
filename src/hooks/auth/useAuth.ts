// hooks/useAuth.ts
import { canWritePath, homePathFor, toRoles, type Role } from "@/lib/navigation";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
}

const readUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

export const useAuth = () => {
  const user = readUser();
  const roles: Role[] = toRoles(user?.roles);

  // admin = akses tulis penuh + Manajemen User. Role lain dibatasi lewat src/lib/navigation.ts.
  const isAdmin = roles.includes("admin");

  return {
    user,
    roles,
    isAdmin,
    /** Boleh tambah/ubah/hapus di halaman `path`? (lihat `writeRoles` di konfigurasi menu) */
    canWrite: (path: string) => canWritePath(path, roles),
    /** Halaman awal role ini (null = tidak punya akses ke menu mana pun) */
    homePath: homePathFor(roles),
  };
};
