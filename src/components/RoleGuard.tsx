import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/hooks/auth/useAuth";
import { canAccessPath } from "@/lib/navigation";
import Forbidden from "./Forbidden";

/*
  Guard berbasis role untuk semua halaman di dalam layout.
  Aturan aksesnya dibaca dari NAV_SECTIONS (src/lib/navigation.ts), konfigurasi yang sama
  dengan sidebar, jadi menu yang tidak tampil juga tidak bisa dibuka lewat URL.
*/
const RoleGuard = () => {
  const { pathname } = useLocation();
  const { roles, homePath } = useAuth();

  if (canAccessPath(pathname, roles)) return <Outlet />;

  // Halaman awal default ("/" atau dashboard) -> alihkan ke halaman pertama milik role ini.
  const p = pathname.toLowerCase();
  if (homePath && (p === "/" || p === "/dashboard")) return <Navigate to={homePath} replace />;

  return <Forbidden homePath={homePath} />;
};

export default RoleGuard;
