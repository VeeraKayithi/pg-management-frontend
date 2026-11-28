import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  BedDouble,
  Users,
  MessageSquare,
  Bell,
  ShieldCheck,
  X,
  ChevronRight,
} from "lucide-react";

import { getRole } from "../../services/authService.js";

const mainNavigation = [
  {
    label: "Overview",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Buildings",
    path: "/admin/buildings",
    icon: Building2,
  },
  {
    label: "Rooms",
    path: "/admin/rooms",
    icon: BedDouble,
  },
  {
    label: "Tenants",
    path: "/admin/tenants",
    icon: Users,
  },
  {
    label: "Communications",
    path: "/admin/communications",
    icon: MessageSquare,
  },
  {
    label: "Notifications",
    path: "/admin/notifications",
    icon: Bell,
  },
];

export default function AdminSidebar({
  isOpen = false,
  onClose = () => {},
}) {
  const role = getRole()
    ?.replace(/^ROLE_/i, "")
    ?.toUpperCase();

  const isSuperAdmin = role === "ADMIN";

  const navigation = [
    ...mainNavigation,
    ...(isSuperAdmin
      ? [
          {
            label: "Staff Accounts",
            path: "/admin/staff-accounts",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="
            fixed
            inset-0
            z-40
            bg-[#183B5B]/40
            backdrop-blur-[2px]
            lg:hidden
          "
        />
      )}

      <aside
        id="admin-sidebar"
        className={`
          fixed
          inset-y-0
          left-0
          z-50
          flex
          h-screen
          w-[min(86vw,320px)]
          shrink-0
          flex-col
          overflow-hidden
          bg-[#183B5B]
          text-white
          shadow-2xl
          transition-transform
          duration-300

          lg:fixed
          lg:inset-y-0
          lg:left-0
          lg:z-20
          lg:w-72
          lg:translate-x-0
          lg:shadow-none

          ${isOpen
            ? "translate-x-0"
            : "-translate-x-full"
          }
        `}
      >

        {/* Mobile close */}
        <div
          className="
            flex
            items-center
            justify-between
            border-b
            border-white/10
            px-5
            py-5
            lg:hidden
          "
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200/70">
              NANDU
            </p>

            <p className="mt-1 text-sm font-bold text-white">
              Management
            </p>
          </div>

          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="
              flex
              h-11
              w-11
              items-center
              justify-center
              rounded-xl
              bg-white/10
              text-white
            "
          >
            <X size={20} />
          </button>
        </div>

        {/* Desktop branding */}
        <div
          className="
            hidden
            border-b
            border-white/15
            px-6
            py-6
            lg:block
          "
        >
          <NavLink
            to="/admin/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div
              className="
                flex
                h-14
                w-14
                shrink-0
                items-center
                justify-center
                rounded-2xl
                bg-white
                p-2
                shadow-md
              "
            >
              <img
                src="/nandu_group_of_hostels_logo.svg"
                alt="NANDU Group of Hostels"
                className="h-full w-full object-contain"
              />
            </div>

            <div>
              <h2 className="text-lg font-black tracking-tight">
                NANDU
              </h2>

              <p
                className="
                  mt-1
                  text-[9px]
                  font-bold
                  uppercase
                  tracking-[0.12em]
                  text-blue-100/80
                "
              >
                Management Portal
              </p>
            </div>
          </NavLink>
        </div>

        {/* Mobile brand */}
        <div
          className="
            flex
            items-center
            gap-3
            border-b
            border-white/10
            px-5
            py-5
            lg:hidden
          "
        >
          <div
            className="
              flex
              h-12
              w-12
              items-center
              justify-center
              rounded-xl
              bg-white
              p-2
            "
          >
            <img
              src="/nandu_group_of_hostels_logo.svg"
              alt="NANDU"
              className="h-full w-full object-contain"
            />
          </div>

          <div>
            <p className="text-lg font-black tracking-tight">
              NANDU
            </p>

            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-blue-100/70">
              Group of Hostels
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Management navigation"
          className="
            flex-1
            overflow-y-auto
            px-3
            py-5
            lg:px-4
            lg:py-7
          "
        >
          <p
            className="
              mb-3
              px-3
              text-[10px]
              font-bold
              uppercase
              tracking-[0.2em]
              text-blue-200/60
            "
          >
            Workspace
          </p>

          <div className="space-y-1.5">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) => `
                    group
                    flex
                    min-h-12
                    items-center
                    gap-3
                    rounded-xl
                    px-4
                    py-3
                    text-sm
                    font-semibold
                    transition-all

                    ${
                      isActive
                        ? `
                          bg-white/[0.13]
                          text-white
                          shadow-sm
                        `
                        : `
                          text-blue-100/75
                          hover:bg-white/[0.08]
                          hover:text-white
                        `
                    }
                  `}
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`
                          flex
                          h-9
                          w-9
                          shrink-0
                          items-center
                          justify-center
                          rounded-lg
                          ${
                            isActive
                              ? "bg-white/10"
                              : "bg-transparent"
                          }
                        `}
                      >
                        <Icon
                          size={19}
                          strokeWidth={
                            isActive ? 2.2 : 1.8
                          }
                        />
                      </span>

                      <span className="flex-1">
                        {item.label}
                      </span>

                      <ChevronRight
                        size={15}
                        className={`
                          transition-all
                          ${
                            isActive
                              ? "translate-x-0 opacity-70"
                              : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-40"
                          }
                        `}
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div
          className="
            border-t
            border-white/10
            px-5
            py-5
          "
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-blue-100/65">
            NANDU Group of Hostels
          </p>

          <p className="mt-1 text-[11px] text-blue-200/55">
            Hyderabad, Telangana
          </p>
        </div>
      </aside>
    </>
  );
}