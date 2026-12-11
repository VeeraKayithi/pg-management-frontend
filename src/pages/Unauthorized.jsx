import { Link } from "react-router-dom";
import {
  ShieldX,
  ArrowLeft,
  LogIn,
  Home,
} from "lucide-react";
import { getRole } from "../services/authService.js";

export default function Unauthorized() {
  const role = getRole()?.toUpperCase();

  const destination = [
    "ADMIN",
    "BUILDING_ADMIN",
    "SUPERVISOR",
  ].includes(role)
    ? "/admin/dashboard"
    : role === "TENANT"
      ? "/tenant/dashboard"
      : "/login";

  const isLogin = destination === "/login";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F5EF] px-4 py-6 text-[#183B5B] sm:px-6 sm:py-10">
      <section className="w-full max-w-[490px] rounded-2xl border border-[#E7E2D8] bg-white p-5 shadow-[0_16px_50px_rgba(24,59,91,0.07)] sm:rounded-xl sm:p-10">

        {/* BRAND */}
        <div className="flex items-center gap-3">
          <img
            src="/nandu_group_of_hostels_logo.svg"
            alt="NANDU"
            className="h-11 w-11 rounded-xl border border-[#E2EAF0] p-1 sm:h-12 sm:w-12 sm:rounded-lg"
          />

          <div>
            <p className="text-sm font-extrabold tracking-wide">
              NANDU
            </p>

            <p className="text-[10px] text-[#7A8C99] sm:text-xs">
              GROUP OF HOSTELS
            </p>
          </div>
        </div>

        {/* MOBILE CONTENT */}
        <div className="mt-10 sm:mt-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCECEC] text-[#B04444]">
            <ShieldX
              size={30}
              strokeWidth={1.8}
            />
          </div>

          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8B6470]">
            Access restricted · 403
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#183B5B] sm:text-3xl">
            You don't have access
          </h1>

          <p className="mt-3 text-[13px] leading-6 text-[#647C8E] sm:text-sm">
            Your account doesn't have permission to
            view this page. Contact your administrator
            if you believe this is a mistake.
          </p>
        </div>

        {/* MOBILE ACTION */}
        <div className="mt-8 sm:mt-8">
          <Link
            to={destination}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#183B5B] px-5 text-[13px] font-semibold text-white transition hover:bg-[#102F4B] sm:inline-flex sm:w-auto sm:rounded-lg sm:text-sm"
          >
            {isLogin ? (
              <LogIn size={16} />
            ) : (
              <Home size={16} />
            )}

            {isLogin
              ? "Return to sign in"
              : "Back to dashboard"}
          </Link>

          {!isLogin && (
            <Link
              to={destination}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E7E2D8] bg-white text-[13px] font-semibold text-[#183B5B] sm:hidden"
            >
              <ArrowLeft size={15} />
              Go back
            </Link>
          )}
        </div>

        {/* MOBILE SUPPORT NOTE */}
        <div className="mt-8 border-t border-[#E7E2D8] pt-4 sm:hidden">
          <p className="text-center text-[10px] leading-5 text-[#78716C]">
            If you believe you should have access,
            please contact your administrator.
          </p>
        </div>
      </section>
    </main>
  );
}