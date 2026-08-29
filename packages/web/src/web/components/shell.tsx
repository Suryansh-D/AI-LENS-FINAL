import { Link, useLocation } from "wouter";
import { Aperture, Images, LayoutGrid, LogOut, Settings, Shield, Sparkles } from "lucide-react";
import { signOut, useSession } from "../lib/auth";
import { useCredits } from "../queries/credits";
import { useAdminMe } from "../queries/admin";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/studio", label: "Studio", icon: Sparkles },
  { href: "/library", label: "Library", icon: Images },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const [location, navigate] = useLocation();
  const session = useSession();
  const credits = useCredits();
  const adminMe = useAdminMe();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0C0D0C] border-b border-white/10">
        <div className="mx-auto max-w-[1500px] px-3 sm:px-6 h-14 flex items-center gap-2 sm:gap-6">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 font-semibold tracking-tight text-[15px]"
          >
            <Aperture className="size-5 text-[#D9FF3F]" />
            AI Lens
          </Link>
          <nav className="flex items-center gap-1 flex-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = location === href || location.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  to={href}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
                    active
                      ? "bg-[rgba(217,255,63,0.12)] text-[#D9FF3F]"
                      : "text-[#A0A39E] hover:text-[#F4F5F3] hover:bg-white/5"
                  }`}
                >
                  <Icon className="size-4" />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              );
            })}
            {adminMe.data?.isAdmin && (
              <Link
                to="/admin"
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
                  location === "/admin" || location.startsWith("/admin/")
                    ? "bg-[rgba(217,255,63,0.12)] text-[#D9FF3F]"
                    : "text-[#A0A39E] hover:text-[#F4F5F3] hover:bg-white/5"
                }`}
              >
                <Shield className="size-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-3">
            {credits.data && (
              <span
                data-tour="credits"
                className="flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-[12px] font-medium"
                title="Each shoot returns 2 images and uses 2 credits"
              >
                <span className="text-[#D9FF3F]">&#10038;</span>
                {credits.data.left}
                <span className="hidden sm:inline text-[#A0A39E]">credits</span>
              </span>
            )}
            {session.data?.user?.isAnonymous ? (
              <Link
                to="/sign-up"
                className="hidden md:flex items-center gap-2 rounded-full border border-[#D9FF3F]/30 px-3 py-1.5 text-[12px] text-[#D9FF3F] transition hover:bg-[rgba(217,255,63,0.1)]"
              >
                Guest. Save your work
              </Link>
            ) : (
              <span className="hidden md:block text-[12px] text-[#A0A39E]">
                {session.data?.user?.email}
              </span>
            )}
            <button
              className="btn-ghost px-2.5 sm:px-3 py-1.5 text-[13px] flex items-center gap-2"
              onClick={async () => {
                await signOut();
                navigate("/");
              }}
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-[1500px] px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
