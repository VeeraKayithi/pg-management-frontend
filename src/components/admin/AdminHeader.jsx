import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";

import {
  getRole,
  getUsername,
  logoutUser,
} from "../../services/authService.js";

import NotificationBell from "../notifications/NotificationBell.jsx";

const ROLE_LABELS = {
  ADMIN: "Super Admin",
  BUILDING_ADMIN: "Building Admin",
  SUPERVISOR: "Supervisor",
};

export function AdminUtilityBar({
  onOpenNavigation,
  navigationOpen,
  menuButtonRef,
}) {
  const navigate = useNavigate();

  const username = getUsername() || "Admin";

  const role = getRole()
    ?.replace(/^ROLE_/i, "")
    ?.toUpperCase();

  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!isSigningOut) return undefined;

    const timer = setTimeout(() => {
      navigate("/login", {
        replace: true,
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, [isSigningOut, navigate]);

  const signOut = () => {
    if (isSigningOut) return;

    logoutUser();
    setIsSigningOut(true);
  };

  const shortName =
    username.length > 18
      ? `${username.slice(0, 18)}...`
      : username;

  return (
    <>
      <header
        className="
          sticky
          top-0
          z-30
          flex
          min-h-[64px]
          items-center
          justify-between
          gap-3
          border-b
          border-[#E7E2D8]
          bg-white/95
          px-4
          backdrop-blur-xl
          sm:px-6
          lg:px-8
        "
      >

        {/* Left side */}
        <div className="flex min-w-0 items-center gap-3">

          {/* Desktop menu button */}
          <button
            ref={menuButtonRef}
            type="button"
            className="
              hidden
              h-10
              w-10
              items-center
              justify-center
              rounded-xl
              border
              border-[#E7E2D8]
              bg-white
              text-[#183B5B]
              lg:hidden
            "
            onClick={onOpenNavigation}
            aria-label="Open navigation menu"
            aria-controls="admin-sidebar"
            aria-expanded={navigationOpen}
          >
            <Menu size={21} />
          </button>

          {/* Mobile brand */}
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">

            <div
              className="
                flex
                h-10
                w-10
                shrink-0
                items-center
                justify-center
                rounded-xl
                bg-white
              "
            >
              <img
                src="/nandu_group_of_hostels_logo.svg"
                alt="NANDU"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <p className="truncate text-[15px] font-black tracking-tight text-[#183B5B]">
                NANDU
              </p>

              <p className="truncate text-[9px] font-bold uppercase tracking-[0.14em] text-[#8A8178]">
                Management
              </p>
            </div>
          </div>

          {/* Desktop context */}
          <span className="hidden text-xs text-[#78716C] lg:block">
            Management workspace
          </span>
        </div>

        {/* Right side */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">

          {/* Desktop user identity */}
          <div className="hidden min-w-0 text-right sm:block">
            <p
              className="
                max-w-[220px]
                truncate
                text-xs
                font-bold
                text-[#183B5B]
              "
              title={username}
            >
              {username}
            </p>

            <p className="text-[11px] text-[#78716C]">
              {ROLE_LABELS[role] || "Management"}
            </p>
          </div>

          {/* Mobile avatar */}
          <div
            className="
              flex
              h-9
              w-9
              items-center
              justify-center
              rounded-full
              bg-[#E8F0F7]
              text-[#183B5B]
              sm:hidden
            "
          >
            <UserRound
              size={17}
              strokeWidth={2}
            />
          </div>

          <div className="flex items-center">
            <NotificationBell
              destination="/admin/notifications"
            />
          </div>

          {/* Desktop logout */}
          <button
            type="button"
            onClick={signOut}
            className="
              hidden
              h-10
              w-10
              items-center
              justify-center
              rounded-xl
              border
              border-[#E7E2D8]
              bg-white
              text-[#183B5B]
              hover:bg-[#E8F0F7]
              sm:flex
            "
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Mobile user greeting strip */}
      <div
        className="
          border-b
          border-[#E7E2D8]
          bg-[#F7F5EF]
          px-4
          py-3
          lg:hidden
        "
      >
        <div className="flex items-center justify-between gap-3">

          <div className="min-w-0">
            <p className="text-[11px] text-[#78716C]">
              Welcome back
            </p>

            <p
              className="
                mt-0.5
                truncate
                text-[15px]
                font-bold
                text-[#183B5B]
              "
              title={username}
            >
              {shortName}
            </p>
          </div>

          <span
            className="
              shrink-0
              rounded-full
              bg-[#E8F0F7]
              px-3
              py-1.5
              text-[10px]
              font-bold
              uppercase
              tracking-wide
              text-[#183B5B]
            "
          >
            {ROLE_LABELS[role] || "Management"}
          </span>
        </div>
      </div>

      {/* Signing out */}
      {isSigningOut && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          role="status"
          aria-live="polite"
          className="
            fixed
            inset-0
            z-[9999]
            flex
            items-center
            justify-center
            bg-[#F7F5EF]
          "
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center text-center"
          >
            <img
              src="/nandu_group_of_hostels_logo.svg"
              alt="NANDU"
              className="
                h-[130px]
                w-[130px]
                object-contain
                sm:h-[150px]
                sm:w-[150px]
              "
            />

            <h2 className="mt-6 text-xl font-bold text-[#183B5B]">
              Signing you out
            </h2>

            <p className="mt-2 text-sm text-[#71889A]">
              See you again soon.
            </p>

            <div
              className="
                mt-6
                h-1
                w-36
                overflow-hidden
                rounded-full
                bg-[#E0E8EF]
              "
            >
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{
                  duration: 1.3,
                  ease: "easeInOut",
                }}
                className="
                  h-full
                  rounded-full
                  bg-[#183B5B]
                "
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}

export default function AdminHeader({
  title,
  subtitle,
  children,
}) {
  return (
    <header className="nandu-page-header">
      <div className="nandu-page-heading">
        <h1>{title}</h1>

        {subtitle && (
          <p>{subtitle}</p>
        )}
      </div>

      {children && (
        <div className="nandu-page-actions">
          {children}
        </div>
      )}
    </header>
  );
}