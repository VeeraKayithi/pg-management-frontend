import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  ChevronDown,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";

import AdminHeader from "../../components/admin/AdminHeader.jsx";

import { getAllBuildings } from "../../services/buildingService.js";
import { getAllRooms } from "../../services/roomService.js";
import { getAllTenants } from "../../services/tenantService.js";
import { getRole } from "../../services/authService.js";

import {
  buildOverview,
  formatNumber,
  idOf,
  occupancyLabel,
  roomAvailability,
  roomMatches,
  roomTypeLabel,
} from "../../utils/overviewMetrics.js";

const statusClasses = {
  available: "bg-emerald-50 text-emerald-800",
  full: "bg-blue-50 text-[#183B5B]",
  unavailable: "bg-amber-50 text-amber-800",
  muted: "bg-slate-100 text-slate-600",
};

const filterOptions = [
  ["ALL", "All"],
  ["OPEN", "Available"],
  ["FULL", "Full"],
  ["UNDER_REPAIR", "Repair"],
  ["BLOCKED", "Blocked"],
  ["REVIEW", "Review"],
];

function Status({ room }) {
  const { label, tone } = roomAvailability(room);

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClasses[tone] || statusClasses.muted
        }`}
    >
      {label}
    </span>
  );
}

function MobileStatCard({ label, value, icon }) {
  return (
    <div className="rounded-2xl border border-[#E7E2D8] bg-white p-3.5 shadow-[0_1px_2px_rgba(24,59,91,0.03)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-[#78716C]">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold leading-none text-[#183B5B]">
            {formatNumber(value)}
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F0F7] text-[#183B5B]">
          {icon}
        </div>
      </div>
    </div>
  );
}

function DetailStat({ label, value }) {
  return (
    <div className="rounded-xl bg-[#F7F5EF] px-3 py-3 text-center">
      <p className="text-[9px] font-medium text-[#78716C]">
        {label}
      </p>

      <p className="mt-1 text-lg font-bold text-[#183B5B]">
        {value}
      </p>
    </div>
  );
}

function RoomDetails({
  room,
  propertyName,
  reduceMotion,
  mobile = false,
  onClose,
}) {
  return (
    <motion.div
      initial={reduceMotion ? false : { height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={
        reduceMotion
          ? undefined
          : { height: 0, opacity: 0 }
      }
      transition={{
        duration: reduceMotion ? 0 : 0.22,
        ease: "easeOut",
      }}
      className="overflow-hidden"
    >
      {mobile ? (
        <div className="border-t border-[#E7E2D8] bg-white px-4 pb-4 pt-3">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4 shadow-[0_1px_2px_rgba(24,59,91,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                  Selected room
                </p>

                <h3 className="mt-1 text-xl font-bold text-[#183B5B]">
                  Room {room.roomNumber}
                </h3>
              </div>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close room details"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#183B5B] hover:bg-[#E8F0F7]"
                >
                  <X size={19} />
                </button>
              )}
            </div>

            <div className="mt-3">
              <Status room={room} />
            </div>

            <p className="mt-3 text-xs text-[#78716C]">
              {propertyName} ·{" "}
              {String(room.sharingType || "")
                .replaceAll("_", " ")
                .toUpperCase()}{" "}
              · {roomTypeLabel(room.roomType)}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#F7F5EF] px-2 py-2 text-center">
                <p className="text-[8px] font-medium text-[#78716C]">
                  Capacity
                </p>
                <p className="mt-0.5 text-base font-bold text-[#183B5B]">
                  {room.capacity || "—"}
                </p>
              </div>

              <div className="rounded-xl bg-[#F7F5EF] px-2 py-2 text-center">
                <p className="text-[8px] font-medium text-[#78716C]">
                  Occupied
                </p>
                <p className="mt-0.5 text-base font-bold text-[#183B5B]">
                  {room.occupied ?? "—"}
                </p>
              </div>

              <div className="rounded-xl bg-[#F7F5EF] px-2 py-2 text-center">
                <p className="text-[8px] font-medium text-[#78716C]">
                  Free
                </p>
                <p className="mt-0.5 text-base font-bold text-[#183B5B]">
                  {room.unavailable || !room.knownStatus
                    ? "—"
                    : room.available}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#78716C]">
                Active residents
              </p>

              {room.residents?.length ? (
                <div className="mt-2 space-y-2">
                  {room.residents.map((tenant) => (
                    <div
                      key={tenant.tenantId}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-lg bg-[#F7F5EF] px-3 py-2"
                    >
                      <p className="min-w-0 truncate text-xs font-bold text-[#183B5B]">
                        {tenant.name}
                      </p>

                      <span className="shrink-0 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-[#183B5B]">
                        {tenant.mobileNumber || "No contact"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-dashed border-[#D7E0E7] bg-[#FAFAF8] px-3 py-3 text-xs text-[#78716C]">
                  No active residents assigned.
                </div>
              )}
            </div>

            <Link
              to="/admin/tenants"
              className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#183B5B] px-4 text-xs font-bold text-white"
            >
              Open tenant directory
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      ) : (
        <div className="border-t border-[#E7E2D8] bg-[#F8FAFC] px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#183B5B]">
                Room {room.roomNumber}
              </h3>

              <p className="mt-1 text-xs text-[#78716C]">
                {propertyName} ·{" "}
                {String(room.sharingType || "")
                  .replaceAll("_", " ")
                  .toLowerCase()}{" "}
                · {roomTypeLabel(room.roomType)}
              </p>
            </div>

            <Status room={room} />
          </div>

          <div className="mt-4 grid max-w-[520px] grid-cols-3 gap-2">
            <DetailStat
              label="Capacity"
              value={room.capacity || "—"}
            />

            <DetailStat
              label="Occupied"
              value={room.occupied ?? "—"}
            />

            <DetailStat
              label="Free"
              value={
                room.unavailable || !room.knownStatus
                  ? "—"
                  : room.available
              }
            />
          </div>

          <div className="mt-4">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#78716C]">
              Active residents
            </p>

            {room.residents?.length ? (
              <div className="mt-2 divide-y divide-[#E7E2D8] rounded-lg border border-[#E7E2D8] bg-white">
                {room.residents.map((tenant) => (
                  <div
                    key={tenant.tenantId}
                    className="px-3 py-3"
                  >
                    <p className="text-sm font-semibold text-[#183B5B]">
                      {tenant.name}
                    </p>

                    <p className="mt-1 text-xs text-[#78716C]">
                      {tenant.mobileNumber ||
                        "Contact unavailable"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#78716C]">
                No active residents assigned.
              </p>
            )}
          </div>

          <Link
            to="/admin/tenants"
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md bg-[#183B5B] px-4 text-xs font-semibold text-white"
          >
            Open tenant directory
            <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </motion.div>
  );
}

function MobileRoomCard({
  room,
  propertyName,
  selectedRoomId,
  setSelectedRoomId,
  reduceMotion,
}) {
  const roomId = idOf(room.roomId);
  const open = selectedRoomId === roomId;

  return (
    <div className="border-t border-[#E7E2D8]">
      <button
        type="button"
        onClick={() =>
          setSelectedRoomId(open ? "" : roomId)
        }
        aria-expanded={open}
        className={`w-full px-4 py-4 text-left ${open ? "bg-[#E8F0F7]" : "bg-white"
          }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#183B5B]">
              Room {room.roomNumber}
            </p>

            <p className="mt-1 text-xs text-[#78716C]">
              {String(room.sharingType || "")
                .replaceAll("_", " ")
                .toLowerCase()}{" "}
              · {roomTypeLabel(room.roomType)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Status room={room} />

            <ChevronDown
              size={18}
              className={`text-[#78716C] transition-transform ${open ? "rotate-180" : ""
                }`}
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#F7F5EF] px-2.5 py-2.5">
            <p className="text-[9px] text-[#78716C]">
              Occupied
            </p>

            <p className="mt-1 text-sm font-bold text-[#183B5B]">
              {room.occupied ?? 0}/{room.capacity || "—"}
            </p>
          </div>

          <div className="rounded-xl bg-[#F7F5EF] px-2.5 py-2.5">
            <p className="text-[9px] text-[#78716C]">
              Beds free
            </p>

            <p className="mt-1 text-sm font-bold text-[#183B5B]">
              {room.unavailable ||
                !room.knownStatus ||
                !room.capacity
                ? "—"
                : room.available}
            </p>
          </div>

          <div className="rounded-xl bg-[#F7F5EF] px-2.5 py-2.5">
            <p className="text-[9px] text-[#78716C]">
              Status
            </p>

            <p className="mt-1 truncate text-[11px] font-bold text-[#183B5B]">
              {roomAvailability(room).label}
            </p>
          </div>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <RoomDetails
            room={room}
            propertyName={propertyName}
            reduceMotion={reduceMotion}
            mobile
            onClose={() => setSelectedRoomId("")}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function DesktopRoomRow({
  room,
  propertyName,
  selectedRoomId,
  setSelectedRoomId,
  reduceMotion,
}) {
  const roomId = idOf(room.roomId);
  const open = selectedRoomId === roomId;

  return (
    <div className="border-t border-[#E7E2D8]">
      <button
        type="button"
        onClick={() =>
          setSelectedRoomId(open ? "" : roomId)
        }
        aria-expanded={open}
        className={`grid min-h-[58px] w-full grid-cols-[1fr_1.5fr_90px_90px_110px_30px] items-center gap-3 px-5 text-left text-sm ${open ? "bg-[#F3F7FA]" : "bg-white"
          }`}
      >
        <span className="font-bold text-[#183B5B]">
          {room.roomNumber}
        </span>

        <span className="text-[#78716C]">
          {String(room.sharingType || "")
            .replaceAll("_", " ")
            .toLowerCase()}{" "}
          · {roomTypeLabel(room.roomType)}
        </span>

        <span>
          {room.occupied ?? 0}/{room.capacity || "—"}
        </span>

        <span>
          {room.unavailable ||
            !room.knownStatus ||
            !room.capacity
            ? "—"
            : room.available}
        </span>

        <Status room={room} />

        <ChevronDown
          size={17}
          className={`text-[#78716C] transition-transform ${open ? "rotate-180" : ""
            }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <RoomDetails
            room={room}
            propertyName={propertyName}
            reduceMotion={reduceMotion}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function BuildingItem({
  property,
  selectedBuildingId,
  setSelectedBuildingId,
  selectedRoomId,
  setSelectedRoomId,
  filter,
  setFilter,
  reduceMotion,
}) {
  const buildingId = idOf(property.buildingId);
  const open = selectedBuildingId === buildingId;

  const rooms = property.rooms || [];

  const matchingRooms = rooms.filter((room) => {
    const key = roomAvailability(room).key;

    return (
      filter === "ALL" ||
      (filter === "REVIEW"
        ? ["UNKNOWN", "OVER_CAPACITY"].includes(key)
        : filter === key)
    );
  });

  const toggleBuilding = () => {
    if (open) {
      setSelectedBuildingId("");
      setSelectedRoomId("");
    } else {
      setSelectedBuildingId(buildingId);
      setSelectedRoomId("");
      setFilter("ALL");
    }
  };

  return (
    <div className="border-b border-[#E7E2D8] last:border-b-0">
      {/* ================= MOBILE BUILDING ================= */}
      <button
        type="button"
        onClick={toggleBuilding}
        aria-expanded={open}
        className={`w-full px-4 py-4 text-left transition sm:hidden ${open ? "bg-[#E8F0F7]" : "bg-white"
          }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F0F7] text-[#183B5B]">
            <Building2 size={20} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#183B5B]">
              {property.buildingName}
            </p>

            <p className="mt-1 text-xs text-[#78716C]">
              {property.city || "Hyderabad"}
            </p>
          </div>

          <ChevronDown
            size={19}
            className={`shrink-0 text-[#78716C] transition-transform ${open ? "rotate-180" : ""
              }`}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2 pl-[56px]">
          <span className="rounded-full bg-[#E8F0F7] px-2.5 py-1 text-[10px] font-semibold text-[#183B5B]">
            {property.summary.rooms} rooms
          </span>

          <span className="rounded-full bg-[#EEF9F4] px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
            {property.summary.availableBeds} beds free
          </span>

          <span className="rounded-full bg-[#F0F4F7] px-2.5 py-1 text-[10px] font-semibold text-[#183B5B]">
            {property.summary.rooms
              ? occupancyLabel(property.summary.occupancy)
              : "—"}
          </span>
        </div>
      </button>

      {/* ================= DESKTOP BUILDING ================= */}
      <button
        type="button"
        onClick={toggleBuilding}
        aria-expanded={open}
        className={`hidden min-h-[64px] w-full grid-cols-[minmax(0,2fr)_90px_110px_110px_100px_30px] items-center gap-3 px-5 text-left text-sm sm:grid ${open ? "bg-[#F3F7FA]" : "bg-white"
          }`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F0F7] text-[#183B5B]">
            <Building2 size={17} />
          </span>

          <span className="min-w-0">
            <span className="block truncate font-bold text-[#183B5B]">
              {property.buildingName}
            </span>

            <span className="mt-0.5 block text-xs text-[#78716C]">
              {property.city || "Hyderabad"}
            </span>
          </span>
        </span>

        <span>{property.summary.rooms}</span>

        <span>{property.summary.availableBeds}</span>

        <span>
          {property.summary.rooms
            ? occupancyLabel(property.summary.occupancy)
            : "—"}
        </span>

        <span>{property.summary.unavailable}</span>

        <ChevronDown
          size={18}
          className={`text-[#78716C] transition-transform ${open ? "rotate-180" : ""
            }`}
        />
      </button>

      {/* ================= ROOMS SLIDE DOWN ================= */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={
              reduceMotion
                ? false
                : { height: 0, opacity: 0 }
            }
            animate={{ height: "auto", opacity: 1 }}
            exit={
              reduceMotion
                ? undefined
                : { height: 0, opacity: 0 }
            }
            transition={{
              duration: reduceMotion ? 0 : 0.24,
              ease: "easeOut",
            }}
            className="overflow-hidden"
          >
            <div className="bg-[#F8FAFC]">
              {/* Mobile room heading */}
              <div className="px-4 pb-3 pt-4 sm:hidden">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#183B5B]">
                      Room inventory
                    </p>

                    <p className="mt-1 text-xs text-[#78716C]">
                      {property.summary.availableBeds} beds currently free
                    </p>
                  </div>

                  <Link
                    to="/admin/rooms"
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs font-semibold text-[#183B5B]"
                  >
                    Manage
                  </Link>
                </div>
              </div>

              {/* Desktop room heading */}
              <div className="hidden items-center justify-between px-5 py-4 sm:flex">
                <div>
                  <p className="text-sm font-bold text-[#183B5B]">
                    Rooms in {property.buildingName}
                  </p>

                  <p className="mt-1 text-xs text-[#78716C]">
                    {property.summary.availableBeds} beds currently free
                  </p>
                </div>

                <Link
                  to="/admin/rooms"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex min-h-9 items-center gap-2 rounded-md border border-[#D7E0E7] bg-white px-3 text-xs font-semibold text-[#183B5B]"
                >
                  Manage rooms
                  <ArrowRight size={14} />
                </Link>
              </div>

              {/* ================= FILTER CHIPS ================= */}
              <div
                className="nandu-filter-scroll flex gap-2 overflow-x-auto border-y border-[#E7E2D8] bg-white px-4 py-3 sm:px-5"
                onClick={(e) => e.stopPropagation()}
              >
                {filterOptions.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setFilter(key);
                      setSelectedRoomId("");
                    }}
                    aria-pressed={filter === key}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[10px] font-semibold transition ${filter === key
                      ? "border-[#183B5B] bg-[#183B5B] text-white"
                      : "border-[#D7E0E7] bg-white text-[#183B5B]"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* ================= MOBILE ROOMS ================= */}
              <div className="bg-white sm:hidden">
                {matchingRooms.map((room) => (
                  <MobileRoomCard
                    key={room.roomId}
                    room={room}
                    propertyName={property.buildingName}
                    selectedRoomId={selectedRoomId}
                    setSelectedRoomId={setSelectedRoomId}
                    reduceMotion={reduceMotion}
                  />
                ))}

                {!matchingRooms.length && (
                  <div className="px-5 py-8 text-center text-xs text-[#78716C]">
                    No rooms match this filter.
                  </div>
                )}
              </div>

              {/* ================= DESKTOP ROOMS ================= */}
              <div className="hidden bg-white sm:block">
                <div className="grid min-h-[42px] grid-cols-[1fr_1.5fr_90px_90px_110px_30px] items-center gap-3 bg-[#E8F0F7] px-5 text-[10px] font-bold uppercase tracking-wide text-[#183B5B]">
                  <span>Room</span>
                  <span>Configuration</span>
                  <span>Occupied</span>
                  <span>Beds free</span>
                  <span>Status</span>
                  <span />
                </div>

                {matchingRooms.map((room) => (
                  <DesktopRoomRow
                    key={room.roomId}
                    room={room}
                    propertyName={property.buildingName}
                    selectedRoomId={selectedRoomId}
                    setSelectedRoomId={setSelectedRoomId}
                    reduceMotion={reduceMotion}
                  />
                ))}

                {!matchingRooms.length && (
                  <div className="px-5 py-8 text-center text-xs text-[#78716C]">
                    No rooms match this filter.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-[100px] animate-pulse rounded-2xl bg-[#E7E2D8]"
          />
        ))}
      </div>

      <div className="hidden h-40 animate-pulse rounded-lg bg-[#DDE7EE] sm:block" />

      <div className="overflow-hidden rounded-xl border border-[#E7E2D8] bg-white">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="border-b border-[#E7E2D8] p-5"
          >
            <div className="h-5 w-36 animate-pulse rounded bg-[#DDE7EE]" />
            <div className="mt-2 h-3 w-20 animate-pulse rounded bg-[#E7E2D8]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshNotice, setRefreshNotice] = useState("");
  const [query, setQuery] = useState("");

  const [selectedBuildingId, setSelectedBuildingId] =
    useState("");

  const [selectedRoomId, setSelectedRoomId] =
    useState("");

  const [filter, setFilter] = useState("ALL");

  const requestId = useRef(0);
  const reduceMotion = useReducedMotion();

  const role = getRole()
    ?.replace(/^ROLE_/i, "")
    ?.toUpperCase();

  const load = useCallback(async () => {
    const currentId = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      const [buildings, rooms, tenants] =
        await Promise.all([
          getAllBuildings(),
          getAllRooms(),
          getAllTenants(),
        ]);

      if (
        ![buildings, rooms, tenants].every(
          Array.isArray
        )
      ) {
        throw new Error(
          "Unexpected response from the server."
        );
      }

      if (currentId !== requestId.current) {
        return false;
      }

      setSnapshot({
        buildings,
        rooms,
        tenants,
        loadedAt: new Date(),
      });

      return true;
    } catch (e) {
      if (currentId === requestId.current) {
        setError(
          e.response?.data?.message ||
          e.message ||
          "Could not load Overview."
        );
      }

      return false;
    } finally {
      if (currentId === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    load();

    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const refreshDashboard = async () => {
    if (loading) return;

    setRefreshNotice("");

    const success = await load();

    if (success) {
      setRefreshNotice("Updated successfully");
    }
  };

  useEffect(() => {
    if (!refreshNotice) return;

    const timer = window.setTimeout(
      () => setRefreshNotice(""),
      4000
    );

    return () => window.clearTimeout(timer);
  }, [refreshNotice]);

  const overview = useMemo(
    () =>
      snapshot
        ? buildOverview(
          snapshot.buildings,
          snapshot.rooms,
          snapshot.tenants
        )
        : null,
    [snapshot]
  );

  const normalizedQuery =
    query.trim().toLowerCase();

  const properties = useMemo(() => {
    if (!overview?.properties) return [];

    return overview.properties.filter(
      (property) => {
        if (!normalizedQuery) return true;

        return (
          [
            property.buildingName,
            property.city,
          ].some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(normalizedQuery)
          ) ||
          property.rooms.some((room) =>
            roomMatches(room, normalizedQuery)
          )
        );
      }
    );
  }, [overview, normalizedQuery]);

  const changeSearch = (value) => {
    setQuery(value);
    setSelectedBuildingId("");
    setSelectedRoomId("");
    setFilter("ALL");
  };

  return (
    <main className="mx-auto max-w-[1500px] bg-[var(--pg-bg)] px-4 pb-24 pt-5 text-[#183B5B] sm:px-7 sm:pb-6 lg:px-9">

      {/* Hide horizontal scrollbar only for our mobile filter strip */}
      <style>
        {`
          .nandu-filter-scroll {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }

          .nandu-filter-scroll::-webkit-scrollbar {
            display: none;
            width: 0;
            height: 0;
          }
        `}
      </style>



      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle size={18} />

          <span className="flex-1">
            {error}
            {snapshot
              ? " Showing the last loaded data."
              : ""}
          </span>

          <button
            onClick={load}
            disabled={loading}
            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {!snapshot ? (
        loading ? (
          <DashboardSkeleton />
        ) : (
          <div className="rounded-xl border border-[#E7E2D8] bg-white p-10 text-sm text-[#78716C]">
            No data available. Use Retry to reload.
          </div>
        )
      ) : (
        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 8 }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.2,
          }}
        >

          {/* =================================================
              MOBILE KPI CARDS
          ================================================= */}
          <section className="grid grid-cols-2 gap-3 sm:hidden">
            <MobileStatCard
              label="Properties"
              value={overview.properties.length}
              icon={<Building2 size={19} />}
            />

            <MobileStatCard
              label="Rooms"
              value={overview.portfolio.rooms}
              icon={
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M3 19V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10" />
                  <path d="M3 15h18" />
                  <path d="M7 11h3v4H7z" />
                  <path d="M14 11h3v4h-3z" />
                </svg>
              }
            />

            <MobileStatCard
              label="Active residents"
              value={overview.activeTenants.length}
              icon={<UserRound size={19} />}
            />

            <MobileStatCard
              label="Beds available"
              value={overview.portfolio.availableBeds}
              icon={
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M4 18v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" />
                  <path d="M4 15h16" />
                  <path d="M6 9V6h5v3" />
                  <path d="M4 18v2" />
                  <path d="M20 18v2" />
                </svg>
              }
            />
          </section>

          {/* =================================================
              DESKTOP PORTFOLIO SUMMARY
          ================================================= */}
          <section className="hidden overflow-hidden rounded-lg border border-[#D7E0E7] bg-[#183B5B] sm:block">
            <div className="flex min-h-14 items-center gap-3 px-5 py-3 text-white">
              <div className="min-w-0 flex-1 text-xs font-semibold tracking-wide">
                NANDU / Portfolio operations
              </div>

              {refreshNotice && (
                <span className="text-xs font-semibold text-blue-100">
                  {refreshNotice}
                </span>
              )}

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={loading}
                className="inline-flex min-h-9 items-center gap-2 rounded border border-white/30 px-3 text-xs font-semibold hover:bg-white/10 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={
                    loading ? "animate-spin" : ""
                  }
                />

                {loading
                  ? "Refreshing…"
                  : "Refresh"}
              </button>
            </div>

            <dl className="grid grid-cols-4">
              {[
                [
                  "Properties",
                  overview.properties.length,
                ],
                [
                  "Rooms",
                  overview.portfolio.rooms,
                ],
                [
                  "Active residents",
                  overview.activeTenants.length,
                ],
                [
                  "Beds available",
                  overview.portfolio
                    .availableBeds,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="border-r border-white/15 px-5 py-5 last:border-r-0"
                >
                  <dt className="text-[10px] font-semibold text-blue-100">
                    {label}
                  </dt>

                  <dd className="mt-1 text-3xl font-bold text-white">
                    {formatNumber(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* =================================================
              PROPERTIES
          ================================================= */}
          <section className="mt-5 overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white sm:rounded-lg">

            {/* MOBILE HEADER */}
            <div className="px-4 pb-3 pt-5 sm:hidden">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#78716C]">
                    Properties
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-[#183B5B]">
                    Your portfolio
                  </h2>
                </div>

                {role !== "SUPERVISOR" && (
                  <Link
                    to="/admin/tenants"
                    className="text-xs font-semibold text-[#183B5B]"
                  >
                    Tenants
                  </Link>
                )}
              </div>

              <label className="relative mt-4 block">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#78716C]"
                />

                <input
                  type="search"
                  value={query}
                  onChange={(e) =>
                    changeSearch(e.target.value)
                  }
                  placeholder="Search properties"
                  className="h-11 w-full rounded-xl border border-[#D7E0E7] bg-[#F8FAFC] pl-9 pr-3 text-sm outline-none focus:border-[#183B5B]"
                />
              </label>
            </div>

            {/* DESKTOP HEADER */}
            <div className="hidden items-end justify-between gap-3 px-5 py-4 sm:flex">
              <div>
                <h2 className="text-lg font-bold">
                  Properties
                </h2>


              </div>

              <div className="flex gap-2">
                <label className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#78716C]"
                  />

                  <input
                    type="search"
                    value={query}
                    onChange={(e) =>
                      changeSearch(e.target.value)
                    }
                    placeholder="Search property or room"
                    className="h-10 w-[280px] rounded-md border border-[#D7E0E7] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#183B5B]"
                  />
                </label>

                {role !== "SUPERVISOR" && (
                  <Link
                    to="/admin/tenants"
                    className="inline-flex h-10 items-center rounded-md bg-[#183B5B] px-4 text-xs font-semibold text-white"
                  >
                    Manage tenants
                  </Link>
                )}
              </div>
            </div>

            {/* DESKTOP COLUMN HEADER */}
            <div className="hidden min-h-[44px] grid-cols-[minmax(0,2fr)_90px_110px_110px_100px_30px] items-center gap-3 bg-[#E8F0F7] px-5 text-[10px] font-bold uppercase tracking-wide sm:grid">
              <span>Property</span>
              <span>Rooms</span>
              <span>Beds free</span>
              <span>Occupancy</span>
              <span>Unavailable</span>
              <span />
            </div>

            {properties.map((property) => (
              <BuildingItem
                key={property.buildingId}
                property={property}
                selectedBuildingId={
                  selectedBuildingId
                }
                setSelectedBuildingId={
                  setSelectedBuildingId
                }
                selectedRoomId={
                  selectedRoomId
                }
                setSelectedRoomId={
                  setSelectedRoomId
                }
                filter={filter}
                setFilter={setFilter}
                reduceMotion={reduceMotion}
              />
            ))}

            {!properties.length && (
              <div className="px-5 py-10 text-center text-sm text-[#78716C]">
                No matching properties.

                <button
                  onClick={() =>
                    changeSearch("")
                  }
                  className="ml-1 font-semibold text-[#183B5B] underline"
                >
                  Clear search
                </button>
              </div>
            )}
          </section>


        </motion.div>
      )}
    </main>
  );
}