import { Link } from "react-router";
import { Home, LogOut, ShieldAlert } from "lucide-react";
import { UseLogout } from "@/hooks/auth/logout";

// Halaman 403 di dalam layout: sidebar tetap tampil (hanya berisi menu yang diizinkan).
const Forbidden = ({ homePath }: { homePath: string | null }) => {
  const { loadingLogout, handleLogout } = UseLogout();

  return (
    <div className="flex min-h-[70dvh] items-center justify-center">
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[#DBE2EF] bg-white shadow-[0_10px_30px_rgb(17,45,78,0.12)]">
        <div className="flex flex-col items-center gap-3 bg-[#112D4E] px-6 py-10 text-center">
          <ShieldAlert className="h-12 w-12 text-white" aria-hidden="true" />
          <p className="text-5xl font-black leading-none tracking-tight text-white">403</p>
        </div>
        <div className="h-1.5 w-full bg-[#3F72AF]" />

        <div className="p-6 text-center sm:p-10">
          <h1 className="text-xl font-extrabold text-[#112D4E] sm:text-2xl">You do not have access</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#50688C]">
            {homePath
              ? "Your account role is not allowed to open this page."
              : "Your account has no role with access to any menu. Please contact an administrator."}
          </p>

          <div className="mt-8 flex justify-center">
            {homePath ? (
              <Link
                to={homePath}
                replace
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#112D4E] px-5 text-sm font-bold text-white outline-none transition hover:bg-[#0B2240] focus-visible:ring-4 focus-visible:ring-[#9DB2D3]"
              >
                <Home className="h-4 w-4" />
                Go to my home page
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loadingLogout}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#112D4E] px-5 text-sm font-bold text-white outline-none transition hover:bg-[#0B2240] focus-visible:ring-4 focus-visible:ring-[#9DB2D3] disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Forbidden;
