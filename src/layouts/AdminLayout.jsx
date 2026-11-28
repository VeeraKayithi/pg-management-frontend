import { useEffect, useRef, useState } from "react";
import { useLocation, useOutlet, useNavigate } from "react-router-dom";
import {
  Home,
  Building2,
  Users,
  Menu,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import AdminSidebar from "../components/admin/AdminSidebar.jsx";
import { AdminUtilityBar } from "../components/admin/AdminHeader.jsx";
import "../styles/admin-workspace.css";

export default function AdminLayout() {
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  const menuButtonRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isSidebarOpen) return undefined;

    const sidebar = document.getElementById("admin-sidebar");
    const menuButton = menuButtonRef.current;

    const desktop = window.matchMedia("(min-width: 1024px)");
    const priorOverflow = document.body.style.overflow;

    if (desktop.matches) {
      setSidebarOpen(false);
      return undefined;
    }

    document.body.style.overflow = "hidden";

    sidebar
      ?.querySelector('button[aria-label="Close menu"]')
      ?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSidebarOpen(false);
      }

      if (event.key !== "Tab") return;

      const controls = Array.from(
        sidebar?.querySelectorAll("a[href],button:not([disabled])") || []
      ).filter((element) => element.getClientRects().length > 0);

      if (!controls.length) return;

      const first = controls[0];
      const last = controls[controls.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    const onResize = () => {
      if (desktop.matches) {
        setSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);

    return () => {
      document.body.style.overflow = priorOverflow;

      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);

      window.requestAnimationFrame(() => {
        if (menuButton?.getClientRects().length) {
          menuButton.focus();
        }
      });
    };
  }, [isSidebarOpen]);

  const mobileNavigation = [
    {
      label: "Home",
      path: "/admin/dashboard",
      icon: Home,
    },
    {
      label: "Properties",
      path: "/admin/buildings",
      icon: Building2,
    },
    {
      label: "Tenants",
      path: "/admin/tenants",
      icon: Users,
    },
  ];

  const isMoreActive = [
    "/admin/rooms",
    "/admin/communications",
    "/admin/notifications",
    "/admin/staff-accounts",
  ].some((path) => location.pathname.startsWith(path));

  return (
    <div className="nandu-admin min-h-screen lg:flex">

      <a
        className="nandu-skip-link"
        href="#admin-workspace-content"
      >
        Skip to content
      </a>

      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div
        className="
          nandu-workspace
          min-w-0
          pb-[84px]
          lg:ml-72
          lg:pb-0
        "
        inert={isSidebarOpen ? true : undefined}
      >

        <AdminUtilityBar
          onOpenNavigation={() => setSidebarOpen(true)}
          navigationOpen={isSidebarOpen}
          menuButtonRef={menuButtonRef}
        />

        <main
          id="admin-workspace-content"
          tabIndex={-1}
        >
          <AnimatePresence
            mode="wait"
            initial={false}
          >
            <motion.div
              key={location.pathname}
              initial={
                reduceMotion
                  ? false
                  : {
                    opacity: 0,
                    y: 8,
                  }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                    opacity: 0,
                    y: -5,
                  }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.18,
                ease: "easeOut",
              }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile management navigation"
        className="
          fixed
          bottom-0
          left-0
          right-0
          z-40
          flex
          h-[76px]
          items-stretch
          border-t
          border-[#E7E2D8]
          bg-white/95
          backdrop-blur-xl
          lg:hidden
        "
      >
        {mobileNavigation.map((item) => {
          const Icon = item.icon;

          const active =
            location.pathname === item.path ||
            (
              item.path !== "/admin/dashboard" &&
              location.pathname.startsWith(item.path)
            );

          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`
                flex
                flex-1
                flex-col
                items-center
                justify-center
                gap-1
                border-0
                bg-transparent
                text-[10px]
                font-semibold
                transition-colors
                ${active
                  ? "text-[#183B5B]"
                  : "text-[#8A8178]"
                }
              `}
            >
              <span
                className={`
                  flex
                  h-9
                  w-12
                  items-center
                  justify-center
                  rounded-full
                  transition-all
                  ${active
                    ? "bg-[#E8F0F7]"
                    : "bg-transparent"
                  }
                `}
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2.3 : 1.8}
                />
              </span>

              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className={`
            flex
            flex-1
            flex-col
            items-center
            justify-center
            gap-1
            border-0
            bg-transparent
            text-[10px]
            font-semibold
            ${isMoreActive
              ? "text-[#183B5B]"
              : "text-[#8A8178]"
            }
          `}
        >
          <span
            className={`
              flex
              h-9
              w-12
              items-center
              justify-center
              rounded-full
              ${isMoreActive
                ? "bg-[#E8F0F7]"
                : "bg-transparent"
              }
            `}
          >
            {isSidebarOpen ? (
              <X size={20} />
            ) : (
              <Menu size={20} />
            )}
          </span>

          <span>More</span>
        </button>
      </nav>
    </div>
  );
}