import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ChevronDown, KeyRound, Loader2, LogOut, Menu, Shield, X } from "lucide-react";
import ChangePasswordDialog from "@/components/Users/ChangePasswordDialog";
import { UseLogout } from "@/hooks/auth/logout";
import { useAuth } from "@/hooks/auth/useAuth";
import { ROLE_LABELS, linkMatches, visibleNav, type NavGroup, type NavLink } from "@/lib/navigation";

/*
  Palet:
  navy #112D4E | biru #3F72AF | muda #DBE2EF | putih #F9F7F7
  turunan: navy gelap #0B2240, hover #1B406B, garis #25476F,
           redup di navy #9DB2D3, aksen terang #8FB0DC
*/

// Menu & hak akses per role didefinisikan di src/lib/navigation.ts (dipakai juga oleh RoleGuard).

const GROUP_STORAGE_KEY = "sidebar:groups";

const readGroupState = (): Record<string, boolean> => {
  try {
    const parsed = JSON.parse(localStorage.getItem(GROUP_STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const groupHasActive = (g: NavGroup, pathname: string) => g.items.some((i) => linkMatches(i, pathname));

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-[#8FB0DC]">
    {children}
  </p>
);

const SidebarComponent = () => {
  const { pathname } = useLocation();
  const { user, roles, homePath } = useAuth();
  const { loadingLogout, handleLogout } = UseLogout();
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);

  const sections = visibleNav(roles);
  const groups = sections.flatMap((s) => s.entries.filter((e): e is NavGroup => e.kind === "group"));
  const activeGroupId = groups.find((g) => groupHasActive(g, pathname))?.id;

  // status buka/tutup grup (disimpan di localStorage); grup berisi halaman aktif selalu dibuka saat masuk
  const [groupOpen, setGroupOpen] = useState<Record<string, boolean>>(() => ({
    ...readGroupState(),
    ...(activeGroupId ? { [activeGroupId]: true } : {}),
  }));

  // Saat pindah halaman: tutup drawer mobile & buka grup yang berisi halaman baru.
  // (penyesuaian state saat render, bukan di effect: tidak ada render ganda)
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
    if (activeGroupId && !groupOpen[activeGroupId]) setGroupOpen((g) => ({ ...g, [activeGroupId]: true }));
  }

  const toggleGroup = (id: string) =>
    setGroupOpen((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // localStorage penuh/diblokir: status tetap berlaku untuk sesi ini
      }
      return next;
    });


  // inisial dari nama, misal "Faiz Ikhsan" -> "FI"
  const inisial = (user?.name ?? "U")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // Escape untuk tutup + kunci scroll body saat drawer terbuka
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  // tutup drawer kalau layar dibesarkan ke desktop
  useEffect(() => {
    const onResize = () => window.innerWidth >= 1024 && setOpen(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const renderLink = ({ to, label, icon: Icon, also }: NavLink, nested = false) => {
    const active = linkMatches({ to, also }, pathname);
    return (
      <li key={to}>
        <Link
          to={to}
          aria-current={active ? "page" : undefined}
          className={`relative flex min-h-11 items-center gap-3 rounded-lg py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#8FB0DC] ${
            nested ? "pl-4 pr-3" : "px-3"
          } ${active ? "bg-[#F9F7F7] text-[#112D4E]" : "text-[#DBE2EF] hover:bg-[#1B406B] hover:text-white"}`}
        >
          {active && !nested && <span className="absolute -left-3 bottom-2 top-2 w-1 rounded-r-full bg-[#8FB0DC]" />}
          <Icon size={nested ? 16 : 18} className={`shrink-0 ${active ? "text-[#3F72AF]" : ""}`} />
          <span className="truncate">{label}</span>
        </Link>
      </li>
    );
  };

  const renderGroup = (g: NavGroup) => {
    const expanded = Boolean(groupOpen[g.id]);
    const hasActive = groupHasActive(g, pathname);
    const panelId = `sidebar-group-${g.id}`;
    const Icon = g.icon;
    return (
      <li key={g.id}>
        <button
          type="button"
          onClick={() => toggleGroup(g.id)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className={`relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#8FB0DC] ${
            hasActive ? "text-white" : "text-[#DBE2EF]"
          } hover:bg-[#1B406B] hover:text-white`}
        >
          {/* penanda halaman aktif tersembunyi di dalam grup yang tertutup */}
          {hasActive && !expanded && (
            <span className="absolute -left-3 bottom-2 top-2 w-1 rounded-r-full bg-[#8FB0DC]" />
          )}
          <Icon size={18} className="shrink-0" />
          <span className="flex-1 truncate">{g.label}</span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`shrink-0 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
          />
        </button>
        <ul
          id={panelId}
          hidden={!expanded}
          className="ml-[1.35rem] mt-1 space-y-1 border-l border-[#25476F] pl-2"
        >
          {g.items.map((i) => renderLink(i, true))}
        </ul>
      </li>
    );
  };

  return (
    <>
      {/* Top bar khusus mobile/tablet */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-[#DBE2EF] bg-white px-3 sm:px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="grid h-10 w-10 place-items-center rounded-lg border border-[#BFCCE3] bg-[#F9F7F7] text-[#112D4E] outline-none transition active:bg-[#DBE2EF] focus-visible:ring-2 focus-visible:ring-[#3F72AF]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#112D4E]">
            <Shield size={16} className="text-white" />
          </div>
          <span className="truncate font-extrabold text-[#112D4E]">PT. Vando </span>
        </div>

        <div className="grid h-10 w-10 place-items-center rounded-full bg-[#DBE2EF] text-xs font-bold text-[#112D4E]">
          {inisial}
        </div>
      </header>

      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-[#0B2240]/70 transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Sidebar */}
      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-[#112D4E] transition-transform duration-300 ease-out lg:translate-x-0 ${
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#25476F] px-4 py-4">
          <Link to={homePath ?? "/"} className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#F9F7F7]">
            <img src="vando1.webp" alt="" />
            </div>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-md font-extrabold text-white mt-2">PT. Vando Teknik Solusi</span>
              <span className="block truncate text-sm  text-[#9DB2D3] mt-1 text-center">Welcome to our </span>
              <span className="block truncate text-sm text-[#9DB2D3] mt-1 text-center">Business Dashboard</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#DBE2EF] transition hover:bg-[#1B406B] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Menu (scroll sendiri kalau layar pendek) */}
        <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          {sections.map((section) => (
            <div key={section.title} className="mt-6 first:mt-0">
              <SectionTitle>{section.title}</SectionTitle>
              <ul className="space-y-1">
                {section.entries.map((e) => (e.kind === "group" ? renderGroup(e) : renderLink(e)))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Profil + logout */}
        <div className="shrink-0 border-t border-[#25476F] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3 rounded-lg bg-[#0B2240] p-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#DBE2EF] text-sm font-bold text-[#112D4E]">
              {inisial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name ?? "-"}</p>
              <p className="truncate text-xs text-[#9DB2D3]">{roles[0] ? ROLE_LABELS[roles[0]] : "-"}</p>
            </div>
            <button
              type="button"
              onClick={() => setPwOpen(true)}
              title="Change password"
              aria-label="Change password"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#DBE2EF] transition hover:bg-[#1B406B] hover:text-white"
            >
              <KeyRound size={18} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loadingLogout}
              title="Logout"
              aria-label="Logout"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#DBE2EF] transition hover:bg-[#1B406B] hover:text-white disabled:opacity-50"
            >
              {loadingLogout ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
            </button>
          </div>
        </div>
      </aside>

      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </>
  );
};

export default SidebarComponent;