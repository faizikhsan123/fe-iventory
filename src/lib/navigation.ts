import {
  ActivityIcon,
  ArrowDown,
  ArrowUp,
  BookUser,
  BoxIcon,
  BriefcaseBusiness,
  Database,
  FileClock,
  GraduationCap,
  ChartNoAxesColumn,
  Handshake,
  LayoutDashboard,
  Receipt,
  Stethoscope,
  UserCog,
  UsersRound,
  UserStar,
  type LucideIcon,
} from "lucide-react";

/*
  Satu sumber kebenaran untuk menu sidebar DAN route guard.
  - `roles`      : role yang boleh MELIHAT menu / membuka route-nya.
  - `writeRoles` : role yang boleh menambah/mengubah/menghapus di halaman itu (default: admin saja).
  Backend tetap wajib memvalidasi; ini hanya pengatur tampilan & navigasi.
*/

export const ROLES = ["admin", "office", "service", "sales"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  office: "Office",
  service: "Service",
  sales: "Sales",
};

export interface NavLink {
  kind: "link";
  to: string;
  label: string;
  icon: LucideIcon;
  roles: readonly Role[];
  writeRoles?: readonly Role[];
  also?: string[]; // path lain yang dianggap bagian dari menu ini (detail, form, alias)
}

export interface NavGroup {
  kind: "group";
  id: string; // kunci simpan status buka/tutup
  label: string;
  icon: LucideIcon;
  items: NavLink[];
}

export interface NavSection {
  title: string;
  entries: (NavLink | NavGroup)[];
}

const STAFF: readonly Role[] = ["admin", "office"]; // admin tulis, office baca saja

const link = (l: Omit<NavLink, "kind">): NavLink => ({ kind: "link", ...l });

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Main menu",
    entries: [
      link({ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: STAFF, also: ["/"] }),
      {
        kind: "group",
        id: "service",
        label: "Service",
        icon: BriefcaseBusiness,
        items: [
          link({
            to: "/invoices",
            label: "Invoice",
            icon: Receipt,
            roles: ["admin", "office", "service"],
            writeRoles: ["admin", "service"],
          }),
          link({ to: "/contracts", label: "Employees Contract", icon: FileClock, roles: STAFF }),
        ],
      },
      link({
        to: "/sales",
        label: "Sales",
        icon: Handshake,
        roles: ["admin", "sales"], // office tidak melihat Sales (backend: sales.view hanya admin+sales)
        writeRoles: ["admin", "sales"],
      }),
      {
        kind: "group",
        id: "master-data",
        label: "Master Data",
        icon: Database,
        items: [
          link({
            to: "/items",
            label: "Master Items",
            icon: BoxIcon,
            roles: STAFF,
            also: ["/create-items", "/update-items"],
          }),
          link({ to: "/supplier", label: "Suppliers", icon: BookUser, roles: STAFF }),
          link({ to: "/mcu", label: "MCU", icon: Stethoscope, roles: STAFF }),
          link({ to: "/trainings", label: "Training", icon: GraduationCap, roles: STAFF }),
          link({ to: "/employes", label: "Employees", icon: UserStar, roles: STAFF }),
          link({ to: "/groups", label: "Groups", icon: UsersRound, roles: STAFF }),
        ],
      },
    ],
  },
  {
    title: "Transactions",
    entries: [
      link({ to: "/stock-masuk", label: "Add Stock", icon: ArrowUp, roles: STAFF }),
      link({ to: "/stock-keluar", label: "Stock Out", icon: ArrowDown, roles: STAFF }),
    ],
  },
  {
    title: "Reports & admin",
    entries: [
      link({ to: "/laporan", label: "Reports", icon: ChartNoAxesColumn, roles: STAFF }),
      link({ to: "/activity-log", label: "Activity Log", icon: ActivityIcon, roles: STAFF }),
      link({ to: "/users", label: "User Management", icon: UserCog, roles: ["admin"] }),
    ],
  },
];

// ---------------------------------------------------------------------------
// Helper (dipakai Sidebar, RoleGuard, Login, dan halaman)
// ---------------------------------------------------------------------------

export const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

/** Ambil role yang dikenal dari array role user (string bebas dari backend). */
export const toRoles = (raw: readonly string[] | null | undefined): Role[] =>
  (raw ?? []).map((r) => r.toLowerCase()).filter(isRole);

const hasAny = (allowed: readonly Role[], roles: readonly Role[]) => roles.some((r) => allowed.includes(r));

const flattenLinks = (): NavLink[] =>
  NAV_SECTIONS.flatMap((s) => s.entries.flatMap((e) => (e.kind === "group" ? e.items : [e])));

const ALL_LINKS = flattenLinks();

const normalize = (path: string) => {
  const p = path.toLowerCase().replace(/\/+$/, "");
  return p === "" ? "/" : p;
};

/** Apakah `pathname` termasuk menu ini (path utama, alias, atau sub-path detail). */
export const linkMatches = (l: Pick<NavLink, "to" | "also">, pathname: string): boolean => {
  const current = normalize(pathname);
  return [l.to, ...(l.also ?? [])].some((p) => {
    const target = normalize(p);
    return target === "/" ? current === "/" : current === target || current.startsWith(target + "/");
  });
};

/** Menu yang memiliki route ini (pencocokan paling spesifik). */
export const findLinkForPath = (pathname: string): NavLink | undefined => {
  let best: NavLink | undefined;
  let bestLen = -1;
  for (const l of ALL_LINKS) {
    for (const p of [l.to, ...(l.also ?? [])]) {
      if (linkMatches({ to: p }, pathname) && p.length > bestLen) {
        best = l;
        bestLen = p.length;
      }
    }
  }
  return best;
};

/** Boleh membuka route ini? Route yang tidak terdaftar di konfigurasi hanya untuk admin (default tolak). */
export const canAccessPath = (pathname: string, roles: readonly Role[]): boolean => {
  const l = findLinkForPath(pathname);
  return l ? hasAny(l.roles, roles) : roles.includes("admin");
};

/** Boleh menambah/mengubah/menghapus data di halaman ini? */
export const canWritePath = (pathname: string, roles: readonly Role[]): boolean => {
  const l = findLinkForPath(pathname);
  return hasAny(l?.writeRoles ?? ["admin"], roles);
};

/** Halaman pertama yang boleh dibuka role ini (tujuan setelah login). null = tidak ada. */
export const homePathFor = (roles: readonly Role[]): string | null =>
  ALL_LINKS.find((l) => hasAny(l.roles, roles))?.to ?? null;

/** Menu yang terlihat untuk role ini: grup kosong & seksi kosong dibuang. */
export const visibleNav = (roles: readonly Role[]): NavSection[] =>
  NAV_SECTIONS.map((s) => ({
    ...s,
    entries: s.entries
      .map((e) => (e.kind === "group" ? { ...e, items: e.items.filter((i) => hasAny(i.roles, roles)) } : e))
      .filter((e) => (e.kind === "group" ? e.items.length > 0 : hasAny(e.roles, roles))),
  })).filter((s) => s.entries.length > 0);
